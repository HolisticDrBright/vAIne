import { useState } from 'react';
import { Text } from 'react-native';
import { router } from 'expo-router';
import { InfoCard, Screen, SecondaryButton } from '@/components/AppChrome';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { daysSince } from '@/domain/profile/coach';
import { recordEvent } from '@/domain/profile/localProfile';
import { toDateKey } from '@/domain/profile/planStreak';

const programs = [
  {
    name: 'Barrier comfort',
    days: 14,
    focus: 'Log how your skin feels after cleansing. Keep a note of tightness.',
  },
  { name: 'Radiance', days: 30, focus: 'Compare visible radiance in the same light each week.' },
  { name: 'Sensitive skin', days: 30, focus: 'Record comfort and review your ingredient exclusions.' },
  { name: 'Healthy aging', days: 60, focus: 'Compare texture using the same facial zone and angle.' },
  {
    name: 'Skin longevity',
    days: 90,
    focus: 'Review consistency, comfort and comparable photos every month.',
  },
  { name: 'Men’s essentials', days: 30, focus: 'Record shaving days and how your skin feels afterwards.' },
  {
    name: 'Minimalist routine',
    days: 14,
    focus: 'Check which products serve the same purpose. Review your spending.',
  },
  {
    name: 'Device diary',
    days: 30,
    focus: 'Record guided sessions. Check your device instructions and eligibility first.',
  },
];
export default function Programs() {
  const { profile, updateProfile, status } = useLocalProfile();
  const { program, experiment } = profile;
  const [initial, setInitial] = useState('Comfortable');
  const day = program ? daysSince(program.start) + 1 : 0;
  const trialDays = experiment ? daysSince(experiment.start) + 1 : 0;
  const logged = experiment
    ? new Set(
        profile.uses
          ?.filter((u) => u.name === experiment.name && u.day >= experiment.start)
          .map((u) => u.day),
      ).size
    : 0;
  return (
    <Screen title="Programs" back>
      {status === 'ready' &&
        (program ? (
          <>
            <InfoCard
              title={program.name + ' · Day ' + day + ' of ' + program.days}
              body={
                day >= program.days
                  ? 'Review your timeline and decide what to keep.'
                  : day === 1
                    ? 'Start with a baseline and record how your skin feels.'
                    : day % 7 === 0
                      ? 'Weekly check-in · compare matched photos and add a reflection.'
                      : (programs.find((p) => p.name === program.name)?.focus ?? 'Log your routine.')
              }
            />
            <SecondaryButton label="View progress" onPress={() => router.navigate('/timeline')} />
            <SecondaryButton
              label="Finish program"
              onPress={() =>
                void updateProfile((p, now) =>
                  recordEvent({ ...p, program: undefined }, now, 'Finished · ' + program.name),
                )
              }
            />
          </>
        ) : (
          programs.map(({ name, days }) => (
            <SecondaryButton
              key={name}
              label={'Start ' + name + ' · ' + days + ' days'}
              onPress={() =>
                void updateProfile((p, now) =>
                  recordEvent(
                    { ...p, program: { name, days, start: toDateKey(new Date(now)) } },
                    now,
                    'Started · ' + name,
                  ),
                )
              }
            />
          ))
        ))}
      <InfoCard
        title="One product at a time"
        body="Choose a product already on your shelf. Take an optional baseline, log daily use on your shelf and record comfort weekly. Other changes can affect the result."
      />
      {experiment ? (
        <>
          <InfoCard
            title={experiment.name}
            body={
              'Started ' +
              experiment.start +
              ' · ' +
              experiment.initial +
              '. Logged on ' +
              logged +
              ' of ' +
              trialDays +
              ' days. Compare the same area in matching light before making a repurchase decision.'
            }
          />
          {['Repurchase', 'Skip', 'Undecided'].map((choice) => (
            <SecondaryButton
              key={choice}
              label={'Finish · ' + choice}
              onPress={() =>
                void updateProfile((p, now) =>
                  recordEvent(
                    { ...p, experiment: undefined },
                    now,
                    experiment.name + ' · ' + logged + '/' + trialDays + ' days logged · ' + choice,
                  ),
                )
              }
            />
          ))}
        </>
      ) : (
        <>
          <Text>Starting comfort</Text>
          {['Comfortable', 'Tight', 'Sensitive', 'Mixed'].map((choice) => (
            <SecondaryButton
              key={choice}
              label={(initial === choice ? '✓ ' : '') + choice}
              onPress={() => setInitial(choice)}
            />
          ))}
          {profile.shelf?.map(({ name }) => (
            <SecondaryButton
              key={name}
              label={'Track ' + name}
              onPress={() =>
                void updateProfile((p, now) =>
                  recordEvent(
                    { ...p, experiment: { name, initial, start: toDateKey(new Date(now)) } },
                    now,
                    'Trial started · ' + name + ' · ' + initial,
                  ),
                )
              }
            />
          ))}
          <SecondaryButton label="Open my shelf" onPress={() => router.navigate('/shelf')} />
        </>
      )}
      <SecondaryButton label="Photographic baseline" onPress={() => router.push('/compare')} />
      <SecondaryButton label="Guided techniques" onPress={() => router.push('/techniques')} />
    </Screen>
  );
}
