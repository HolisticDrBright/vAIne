import { useState } from 'react';
import { Share, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { daysSince } from '@/domain/profile/coach';
import { recordEvent } from '@/domain/profile/localProfile';
import { toDateKey } from '@/domain/profile/planStreak';
import { InfoCard, SecondaryButton } from './AppChrome';
import { colors } from '@/theme';

export function WeeklyReport() {
  const { profile, updateProfile, status } = useLocalProfile();
  const [days, setDays] = useState(7);
  const [show, setShow] = useState(false);
  const uses = (profile.uses ?? []).filter((u) => daysSince(u.day) >= 0 && daysSince(u.day) < days);
  const count = new Set(uses.map((u) => u.day)).size;
  const reflections = (profile.timeline ?? []).filter(
    (e) => e.text.startsWith('Weekly reflection') && daysSince(toDateKey(new Date(e.at))) < days,
  );
  const summary =
    'vAIne · ' +
    count +
    ' of the last ' +
    days +
    ' days logged. ' +
    reflections.length +
    ' weekly reflections.';
  const today = toDateKey(new Date());
  return (
    <>
      <InfoCard title="Consistency" body={summary} />
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: 7 }, (_, i) => {
          const n = uses.filter((u) => daysSince(u.day) === 6 - i).length;
          return (
            <View
              key={i}
              accessibilityLabel={String(6 - i) + ' days ago, ' + n + ' entries'}
              style={{
                flex: 1,
                backgroundColor: n ? colors.oliveDark : colors.line,
                height: 10,
                borderRadius: 5,
              }}
            />
          );
        })}
      </View>
      <Text style={{color:colors.text}}>Last seven days · filled days have a log</Text>
      <SecondaryButton
        label={days === 7 ? 'Monthly summary' : 'Weekly summary'}
        onPress={() => setDays(days === 7 ? 30 : 7)}
      />
      <SecondaryButton
        label="Share consistency only"
        onPress={() => void Share.share({ message: summary })}
      />
      <SecondaryButton
        label={show ? 'Close activity log' : 'Daily activity and lifestyle'}
        onPress={() => setShow(!show)}
      />
      {show && status === 'ready' && (
        <>
          {[
            'Short sleep',
            'Stress',
            'Travel',
            'Time outdoors',
            'Exercise',
            'Dry weather',
            'Shaving',
            'Cycle change',
            'High outdoor UV',
            'Dry air',
            'High humidity',
            'Poor air quality',
          ].map((tag) => {
            const text = 'Context · ' + tag;
            const selected = profile.timeline?.some(
              (e) => e.text === text && toDateKey(new Date(e.at)) === today,
            );
            return (
              <SecondaryButton
                key={tag}
                label={(selected ? '✓ ' : '') + tag}
                onPress={() =>
                  void updateProfile((p, now) => {
                    const timeline = p.timeline?.filter(
                      (e) => e.text !== text || toDateKey(new Date(e.at)) !== today,
                    );
                    return selected ? { ...p, timeline, updatedAtIso: now } : recordEvent(p, now, text);
                  })
                }
              />
            );
          })}
          {uses.map((u) => (
            <Text style={{color:colors.text}} key={u.day + u.key}>
              {u.day} · {u.name}
            </Text>
          ))}
        </>
      )}
      <SecondaryButton label="Programs and product trials" onPress={() => router.push('/programs')} />
    </>
  );
}
