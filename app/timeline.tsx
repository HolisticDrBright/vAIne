import { colors } from '@/theme';
import { router } from 'expo-router';
import { ContextLog } from '@/components/ContextLog';
import { WeeklyReport } from '@/components/WeeklyReport';
import { Text } from 'react-native';
import { InfoCard, Screen, SecondaryButton } from '@/components/AppChrome';
import { recordEvent } from '@/domain/profile/localProfile';
import { toDateKey } from '@/domain/profile/planStreak';
import { useLocalProfile } from '@/state/LocalProfileContext';

function weekOf(iso: string) {
  const day = new Date(iso);
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7));
  return toDateKey(day);
}

export default function TimelineScreen() {
  const { profile, status, updateProfile } = useLocalProfile();
  const events = profile.timeline ?? [];
  const reflect = (feeling: string) =>
    void updateProfile((current, now) => {
      const history = (current.timeline ?? []).filter(
        (event) => !event.text.startsWith('Weekly reflection · ') || weekOf(event.at) !== weekOf(now),
      );
      return recordEvent({ ...current, timeline: history }, now, 'Weekly reflection · ' + feeling);
    });
  return (
    <Screen title="Weekly timeline" back>
      <WeeklyReport />
      <ContextLog />
      <InfoCard
        title="How did your skin feel this week?"
        body="Optional. Choose again to update this week’s reflection."
      />
      {status === 'ready' &&
        ['Comfortable', 'Tight', 'Sensitive', 'Mixed'].map((feeling) => (
          <SecondaryButton key={feeling} label={feeling} onPress={() => reflect(feeling)} />
        ))}
      <SecondaryButton label="Compare matched photos" onPress={() => router.push('/compare')} />
      {!events.length && <Text style={{color:colors.text}}>Your check-ins, product changes, and reflections will appear here.</Text>}
      {events.map((event, index) => (
        <InfoCard
          key={event.at + index}
          title={new Date(event.at).toLocaleDateString(undefined, {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}
          body={event.text}
        />
      ))}
    </Screen>
  );
}
