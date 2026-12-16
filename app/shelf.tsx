import { colors } from '@/theme';
import { router } from 'expo-router';
import { ShelfDetails } from '@/components/ShelfDetails';
import { auditShelf } from '@/domain/profile/coach';
import { useMemo, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { InfoCard, Screen, SecondaryButton } from '@/components/AppChrome';
import { getRoutineCatalog } from '@/data/routineCatalog';
import { recordEvent, type LocalProfile } from '@/domain/profile/localProfile';
import { useLocalProfile } from '@/state/LocalProfileContext';

type ShelfItem = NonNullable<LocalProfile['shelf']>[number];
const categories = {
  cleanse: 'Cleanser',
  hydrate: 'Moisturizer',
  protect: 'Sun protection',
  support: 'Targeted care',
  weekly: 'Weekly care',
} as const;

export default function ShelfScreen() {
  const { profile, status, updateProfile } = useLocalProfile();
  const [query, setQuery] = useState('');
  const [slot, setSlot] = useState<ShelfItem['slot']>('cleanse');
  const catalog = useMemo(() => getRoutineCatalog(), []);
  const shelf = profile.shelf ?? [];
  const audit = auditShelf(shelf, catalog.products);
  const name = query.trim();
  const valid = name.length > 0 && !/(?:https?:|file:|data:image|base64|"uri")/i.test(name);
  const matches =
    valid && catalog.source === 'reviewed_catalog'
      ? catalog.products
          .filter((p) => (p.brandName + ' ' + p.productName).toLowerCase().includes(name.toLowerCase()))
          .slice(0, 8)
      : [];
  const add = (item: ShelfItem) => {
    void updateProfile((current, now) => {
      const items = current.shelf ?? [];
      if (items.length >= 100 || items.some((entry) => entry.name.toLowerCase() === item.name.toLowerCase()))
        return current;
      return recordEvent({ ...current, shelf: [...items, item] }, now, 'Added to shelf · ' + item.name);
    });
    setQuery('');
  };
  return (
    <Screen title="My shelf" back>
      <InfoCard
        title="Use what you own"
        body="Search for a product or enter its name and category. Eligible catalog matches get priority within a routine step. Manually entered formulas stay unverified."
      />
      <SecondaryButton label="Scan products or paste ingredients" onPress={() => router.navigate('/scan')} />
      {shelf.length > 0 && (
        <InfoCard
          title="Shelf coverage"
          body={[
            audit.gaps.length
              ? 'Categories absent · ' + audit.gaps.join(', ')
              : 'All three basic categories are present.',
            ...audit.pairs,
            'Coverage describes inventory only. Unverified formulas need review.',
          ].join(' ')}
        />
      )}
      <SecondaryButton
        label="Compare products and spending"
        onPress={() => router.push('/compare-products')}
      />
      {status === 'ready' && shelf.length < 100 ? (
        <>
          <TextInput placeholderTextColor={colors.muted}
            accessibilityLabel="Product name"
            placeholder="Brand or product name"
            value={query}
            maxLength={100}
            onChangeText={setQuery}
            style={{ color:colors.text, padding: 14, borderWidth: 1, borderRadius: 10 }}
          />
          {matches.map((p) => (
            <SecondaryButton
              key={p.id}
              label={'Add ' + p.brandName + ' ' + p.productName}
              onPress={() =>
                add({
                  name: (p.brandName + ' ' + p.productName).slice(0, 100),
                  slot: p.routineSlot,
                  productId: p.id,
                })
              }
            />
          ))}
          {valid ? (
            <View>
              <Text style={{color:colors.text}}>Category for manual entry</Text>
              {(Object.keys(categories) as ShelfItem['slot'][]).map((key) => (
                <SecondaryButton
                  key={key}
                  label={(slot === key ? '✓ ' : '') + categories[key]}
                  onPress={() => setSlot(key)}
                />
              ))}
              <SecondaryButton
                label="Save unverified product"
                onPress={() => add({ name, slot, productId: null })}
              />
            </View>
          ) : null}
        </>
      ) : null}
      {shelf.length === 0 ? <Text style={{color:colors.text}}>Your shelf is empty.</Text> : null}
      {shelf.map((item) => (
        <View key={item.name}>
          <InfoCard
            title={item.name}
            body={
              categories[item.slot] + (item.productId ? ' · Catalog identity only' : ' · Unverified formula')
            }
          />
          <ShelfDetails item={item} product={catalog.products.find((p) => p.id === item.productId)} />
          <SecondaryButton
            label={'Remove ' + item.name}
            onPress={() =>
              void updateProfile((current, now) =>
                recordEvent(
                  { ...current, shelf: (current.shelf ?? []).filter((entry) => entry.name !== item.name) },
                  now,
                  'Removed from shelf · ' + item.name,
                ),
              )
            }
          />
        </View>
      ))}
    </Screen>
  );
}
