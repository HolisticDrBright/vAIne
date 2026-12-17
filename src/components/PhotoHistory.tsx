import { useState, useEffect } from 'react';
import { Image, View, Alert } from 'react-native';
import { InfoCard, SecondaryButton } from './AppChrome';
import { useAuth } from '@/state/AuthContext';
import { useCaptureSession } from '@/state/CaptureSessionContext';
import { listFollowups, saveProgressBaseline } from '@/services/progressBaselineStorage';
import type { ProgressBaseline } from '@/domain/progress/progressBaseline';

export function PhotoHistory({ baseline, canSave }: { baseline: ProgressBaseline; canSave: boolean }) {
  const { auth } = useAuth();
  const owner = auth.account ? 'account-' + auth.account.userId : 'guest';
  const { session } = useCaptureSession();
  const [rows, setRows] = useState<ProgressBaseline[]>([]);
  const [index, setIndex] = useState(0);
  const [angle, setAngle] = useState(0);
  const [width, setWidth] = useState(0);
  const [split, setSplit] = useState(0.5);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState(false);
  useEffect(() => {
    let live = true;
    setRows([]);
    setBusy(true);
    listFollowups(owner)
      .then((items) => {
        if (live) {
          setRows(items);
          setIndex(Math.max(0, items.length - 1));
        }
      })
      .catch(() => {
        if (live) setError(true);
      })
      .finally(() => {
        if (live) setBusy(false);
      });
    return () => {
      live = false;
    };
  }, [owner]);
  useEffect(() => {
    if (!playing || rows.length < 2) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % rows.length), 1500);
    return () => clearInterval(timer);
  }, [playing, rows.length]);
  async function save() {
    if (!session.id || busy) return;
    setBusy(true);
    try {
      const row = await saveProgressBaseline(session.id, session.captures, owner, true);
      setRows([...rows, row]);
      setIndex(rows.length);
    } catch {
      Alert.alert('Could not save follow-up', 'Check device storage and try again.');
    } finally {
      setBusy(false);
    }
  }
  const first = baseline.captures[angle];
  const next = rows[index]?.captures.find((c) => c.angle === first.angle);
  return (
    <>
      <InfoCard
        title="Private photo journal"
        body="Optional follow-ups keep all three angles on this device until you delete the baseline and journal. Device backups may include them. Guest photos are visible to other guests on this device. Compare similar lighting and framing."
      />
      {error && <InfoCard title="Journal unavailable" body="Reopen Progress to retry." />}
      {canSave && !busy && !error && !rows.some((r) => r.sourceSessionId === session.id) && (
        <SecondaryButton
          label="Save three follow-up photos locally"
          onPress={() =>
            Alert.alert('Keep these photos?', 'They remain after you clear this check-in.', [
              { text: 'Cancel' },
              { text: 'Save locally', onPress: () => void save() },
            ])
          }
        />
      )}
      {next && (
        <>
          <InfoCard
            title={first.angle.replace('_', ' ') + ' · ' + (index + 1) + ' of ' + rows.length}
            body={
              'Left ' +
              new Date(first.capturedAtIso).toLocaleDateString() +
              ' · Right ' +
              new Date(next.capturedAtIso).toLocaleDateString() +
              ' · Drag to compare'
            }
          />
          <View
            style={{ aspectRatio: 0.8, overflow: 'hidden' }}
            onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
            accessible
            accessibilityRole="adjustable"
            accessibilityLabel="Baseline visible percentage"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(split * 100) }}
            accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
            onAccessibilityAction={(e) =>
              setSplit(
                Math.min(1, Math.max(0, split + (e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1))),
              )
            }
            onStartShouldSetResponder={() => true}
            onResponderMove={(e) => {
              if (width) setSplit(Math.max(0, Math.min(1, e.nativeEvent.locationX / width)));
            }}
          >
            <View pointerEvents="none" style={{ height: '100%' }}>
              <Image source={{ uri: next.uri }} style={{ width, height: '100%' }} />
            </View>
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                width: width * split,
                height: '100%',
                overflow: 'hidden',
                borderRightWidth: 2,
                borderColor: 'white',
              }}
            >
              <Image source={{ uri: first.uri }} style={{ width, height: '100%' }} />
            </View>
          </View>
          <SecondaryButton label="Switch angle" onPress={() => setAngle((angle + 1) % 3)} />
          {rows.length > 1 && (
            <>
              <SecondaryButton label="Next check-in" onPress={() => setIndex((index + 1) % rows.length)} />
              <SecondaryButton
                label={playing ? 'Pause' : 'Play follow-ups'}
                onPress={() => setPlaying(!playing)}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
