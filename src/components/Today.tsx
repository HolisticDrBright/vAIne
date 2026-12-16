import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { getRoutineCatalog } from '@/data/routineCatalog';
import { routineFor, toggleUse, daysSince } from '@/domain/profile/coach';
import { toDateKey } from '@/domain/profile/planStreak';
import { colors } from '@/theme';
import { InfoCard, SecondaryButton } from './AppChrome';

export function Today() {
  const { profile, updateProfile } = useLocalProfile();
  const [period, setPeriod] = useState<'am' | 'pm'>(new Date().getHours() < 16 ? 'am' : 'pm');
  const catalog = getRoutineCatalog();
  const plan = routineFor(profile, catalog.source === 'reviewed_catalog' ? catalog.products : []);
  const day = toDateKey(new Date());
  const due = profile.shelf?.filter(
    (item) => item.opened && item.duration && daysSince(item.opened) >= item.duration,
  );
  const steps = plan?.[period] ?? [];
  const done = (key: string) => profile.uses?.some((use) => use.day === day && use.key === key);
  return (
    <>
      {profile.program && (
        <InfoCard
          title={profile.program.name}
          body={daysSince(profile.program.start)>=profile.program.days?'Program complete. Review your progress.':'Day ' + (daysSince(profile.program.start) + 1) + ' of ' + profile.program.days}
        />
      )}
      {due?.length ? (
        <SecondaryButton
          label={'Check supply · ' + due.length + ' on your shelf'}
          onPress={() => router.navigate('/shelf')}
        />
      ) : null}
      {plan && (
        <View style={{ backgroundColor: colors.panel, padding: 16, borderRadius: 22, gap: 10 }}>
          <Text style={{ fontWeight: '700', color: colors.oliveDark }}>
            {profile.lastCheckIn?.mode === 'live' ? 'TODAY' : 'FICTIONAL SAMPLE'} ·{' '}
            {steps.filter((s) => done(period + s.id)).length} of {steps.length} logged
          </Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(['am', 'pm'] as const).map((value) => (
              <Pressable
                key={value}
                accessibilityRole="tab"
                accessibilityState={{ selected: period === value }}
                onPress={() => setPeriod(value)}
                style={{
                  flex: 1,
                  padding: 13,
                  backgroundColor: period === value ? colors.oliveDark : colors.cream,
                  borderRadius: 16,
                }}
              >
                <Text style={{ textAlign: 'center', color: period === value ? colors.white : colors.text }}>
                  {value === 'am' ? 'Morning' : 'Evening'}
                </Text>
              </Pressable>
            ))}
          </View>
          {steps.map((step) => {
            const key = period + step.id;
            const name = step.product?.productName ?? step.title;
            return (
              <Pressable
                key={key}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: !!done(key) }}
                disabled={profile.lastCheckIn?.mode !== 'live'}
                onPress={() => void updateProfile((current, now) => toggleUse(current, now, key, name))}
                style={{ paddingVertical: 10, borderBottomWidth: 1, borderColor: colors.line }}
              >
                <Text style={{ fontSize: 16, color: colors.text, fontWeight: '600' }}>
                  {done(key) ? '✓' : '○'} {name}
                </Text>
                <Text style={{ color: colors.muted, lineHeight: 21 }}>{step.instruction}</Text>
              </Pressable>
            );
          })}
          <SecondaryButton
            label="Full routine and options"
            onPress={() => router.push({ pathname: '/routine', params: { period } })}
          />
        </View>
      )}
    </>
  );
}
