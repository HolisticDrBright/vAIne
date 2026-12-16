import { explainLabel } from '@/domain/profile/studio';
import { colors } from '@/theme';
import { useRef, useState } from 'react';
import { Platform, Text, TextInput } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { requireOptionalNativeModule } from 'expo';
import { File, Paths } from 'expo-file-system';
import * as Picker from 'expo-image-picker';
import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { InfoCard, Screen, PrimaryButton, SecondaryButton } from '@/components/AppChrome';
import { getRoutineCatalog } from '@/data/routineCatalog';
import { matchLabels } from '@/domain/profile/coach';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { overlaps } from '@/domain/recommendations/eligibility';
import { recordEvent } from '@/domain/profile/localProfile';

const reader = requireOptionalNativeModule<{ readLabel?: (uri: string) => Promise<string> }>(
  'VaineFaceDetection',
);
export default function Scan() {
  const { profile, updateProfile, status } = useLocalProfile();
  const [permission, request] = useCameraPermissions();
  const [camera, setCamera] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [label, setLabel] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useFocusEffect(useCallback(() => () => setCamera(false), []));
  const catalog = getRoutineCatalog();
  const matches = matchLabels(label, catalog.source === 'reviewed_catalog' ? catalog.products : []);
  const avoid = profile.routineIntake?.avoidIngredients.filter((a) => overlaps([a], [label])) ?? [];
  async function read(source: 'camera' | 'library') {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setCamera(false);
    setMessage('');
    let local: File | undefined;
    try {
      if (source === 'camera' && !permission?.granted && !(await request()).granted) {
        setMessage('Camera permission is off. You can paste label text below.');
        return;
      }
      const pick = source === 'camera' ? Picker.launchCameraAsync : Picker.launchImageLibraryAsync;
      const result = await pick({ mediaTypes: ['images'], quality: 0.9 });
      if (result.canceled) return;
      const uri = result.assets[0].uri;
      if (uri.startsWith(Paths.cache.uri)) local = new File(uri);
      const text = await reader?.readLabel?.(uri);
      setLabel(text?.slice(0, 5000) ?? '');
      setMessage(
        text
          ? 'Verify the text and exact formula against the package before adding it.'
          : 'No readable text. Try a closer label photo.',
      );
    } catch {
      setMessage('Could not read this image. Paste the product name or ingredients below.');
    } finally {
      try {
        if (local?.exists) local.delete();
      } catch {
        setMessage('The temporary image could not be cleared from cache.');
      }
      setBusy(false);
      lock.current = false;
    }
  }
  const existing = profile.shelf?.find((item) => barcode && item.barcode === barcode);
  return (
    <Screen title="Scan" back>
      <PrimaryButton label="Start a skin check-in" onPress={() => router.navigate('/skin')} />
      <InfoCard
        title="Identify a product"
        body="Use a shelf photo, screenshot or label to find possible matches. Barcodes recall items you have linked on this device. Confirm each match yourself."
      />
      {Platform.OS === 'ios' && reader?.readLabel && (
        <>
          <PrimaryButton
            label="Photograph shelf or label"
            disabled={busy}
            onPress={() => void read('camera')}
          />
          <SecondaryButton label="Choose a product image" onPress={() => void read('library')} />
        </>
      )}
      <SecondaryButton
        label={camera ? 'Close scanner' : 'Scan a barcode'}
        onPress={async () => {
          if (camera) {
            setCamera(false);
            return;
          }
          if (permission?.granted || (await request()).granted) {
            setBarcode('');
            setCamera(true);
          } else setMessage('Camera permission is off. Search below.');
        }}
      />
      {camera && (
        <CameraView
          style={{ height: 220 }}
          barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8', 'upc_a', 'upc_e'] }}
          onBarcodeScanned={({ data }) => {
            if (/^\d{8,14}$/.test(data)) {
              setBarcode(data);
              setCamera(false);
              setMessage('');
            }
          }}
        />
      )}
      {barcode && (
        <InfoCard
          title={barcode}
          body={existing?.name ?? 'New barcode. Confirm a matching product below to link it.'}
        />
      )}
      {barcode && <SecondaryButton label="Clear barcode" onPress={() => setBarcode('')} />}
      <TextInput placeholderTextColor={colors.muted}
        accessibilityLabel="Product or ingredients"
        multiline
        maxLength={5000}
        placeholder="Paste a product name or ingredient list"
        value={label}
        onChangeText={setLabel}
        style={{ color:colors.text, padding: 15, minHeight: 94, maxHeight: 200, borderWidth: 1, borderRadius: 16 }}
      />
      <Text accessibilityLiveRegion="polite">{busy ? 'Reading on device…' : message}</Text>
      {label.trim() && (
        <InfoCard
          title="Ingredient check"
          body={
            (avoid.length
              ? 'Possible matches to your avoid list · ' + avoid.join(', ')
              : 'No saved exclusions identified in the entered text.') +
            ' Incomplete labels, spelling and ingredient aliases can hide matches. Confirm the full formula.'
          }
        />
      )}
      {!!label.trim() && explainLabel(label, catalog.source==='reviewed_catalog'
        ? catalog.products.filter(p=>profile.shelf?.some(s=>s.productId===p.id)).flatMap(p=>p.ingredients).join(', ') : '')
        .map(note=><InfoCard key={note} title="Label and cabinet" body={note}/>)}
      {matches.map((p) => (
        <SecondaryButton
          key={p.id}
          label={'Confirm · ' + p.brandName + ' ' + p.productName}
          onPress={() => {
            if (status !== 'ready') return;
            void updateProfile((current, now) => {
              const shelf = current.shelf ?? [];
              const name = (p.brandName + ' ' + p.productName).slice(0, 100);
              if (barcode && shelf.some((x) => x.barcode === barcode && x.productId !== p.id)) {
                setMessage('This code already belongs to a different item.');
                return current;
              }
              const prior = shelf.find((x) => x.productId === p.id);
              if (!prior && shelf.length >= 100) {
                setMessage('Shelf is full.');
                return current;
              }
              const item = {
                ...prior,
                name,
                slot: p.routineSlot,
                productId: p.id,
                barcode: barcode || prior?.barcode,
              };
              setMessage('Saved ' + name + ' to your shelf.');
              setBarcode('');
              return recordEvent(
                { ...current, shelf: [...shelf.filter((x) => x.productId !== p.id), item] },
                now,
                'Confirmed on shelf · ' + name,
              );
            });
          }}
        />
      ))}
      <SecondaryButton label="My shelf and manual entry" onPress={() => router.navigate('/shelf')} />
    </Screen>
  );
}
