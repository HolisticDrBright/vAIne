import { useState } from 'react';
import { TextInput } from 'react-native';
import { InfoCard, SecondaryButton } from './AppChrome';
import { colors } from '@/theme';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { recordEvent } from '@/domain/profile/localProfile';
import { toDateKey } from '@/domain/profile/planStreak';

export function ContextLog() {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState('Apple Health');
  const [hours, setHours] = useState('');
  const [score, setScore] = useState('');
  const { status, updateProfile } = useLocalProfile();
  const valid =
    /^\d{1,2}(\.\d{1,2})?$/.test(hours) &&
    Number(hours) <= 24 &&
    (source !== 'Oura' || !score || (/^\d{1,3}$/.test(score) && Number(score) <= 100));
  const field = {
    color: colors.text,
    borderColor: colors.line,
    borderWidth: 1,
    padding: 14,
    borderRadius: 12,
  };
  return (
    <>
      <SecondaryButton
        label={open ? 'Close sleep log' : 'Add sleep from Apple Health or Oura'}
        onPress={() => setOpen(!open)}
      />
      {open && (
        <>
          <InfoCard
            title="Last night"
            body="Enter the values displayed in your health app. This manual log stays on this device. It does not affect product recommendations or shared reports."
          />
          {['Apple Health', 'Oura'].map((name) => (
            <SecondaryButton
              key={name}
              label={(source === name ? 'Selected · ' : '') + name}
              onPress={() => setSource(name)}
            />
          ))}
          <TextInput
            value={hours}
            keyboardType="decimal-pad"
            accessibilityLabel="Sleep in hours"
            placeholder="Hours asleep, e.g. 7.5"
            placeholderTextColor={colors.muted}
            style={field}
            onChangeText={(v) => setHours(v.replace(',', '.'))}
          />
          {source === 'Oura' && (
            <TextInput
              value={score}
              keyboardType="number-pad"
              accessibilityLabel="Optional readiness score"
              placeholder="Readiness 0–100, optional"
              placeholderTextColor={colors.muted}
              style={field}
              onChangeText={setScore}
            />
          )}
          {valid && status === 'ready' && (
            <SecondaryButton
              label="Save to timeline"
              onPress={() => {
                void updateProfile((p, now) => {
                  const timeline = p.timeline?.filter(
                    (e) =>
                      !e.text.startsWith('Sleep log · ') ||
                      toDateKey(new Date(e.at)) !== toDateKey(new Date(now)),
                  );
                  return recordEvent(
                    { ...p, timeline },
                    now,
                    'Sleep log · ' +
                      source +
                      ' · ' +
                      Number(hours) +
                      ' h' +
                      (source === 'Oura' && score ? ' · Readiness ' + Number(score) : ''),
                  );
                });
                setHours('');
                setScore('');
                setOpen(false);
              }}
            />
          )}
        </>
      )}
    </>
  );
}
