import { router } from 'expo-router';
import { Screen, InfoCard, PrimaryButton, SecondaryButton } from '@/components/AppChrome';
import { useAnalysisSession } from '@/state/AnalysisSessionContext';
import { useAnalysisRuntime } from '@/state/AnalysisRuntime';
import { leadObservations } from '@/domain/analysis/leadObservations';
export default function Skin() {
  const { analysis } = useAnalysisSession();
  const { demoReason, route } = useAnalysisRuntime();
  return (
    <Screen title="My skin" back>
      <SecondaryButton label="Skin longevity and monthly review" onPress={()=>router.push('/longevity')}/>
      {analysis.result && (
        <>
          <InfoCard
            title={analysis.record?.mode === 'live' ? 'Last check-in' : 'Fictional sample'}
            body={leadObservations(analysis.result)[0]?.text ?? analysis.result.summary}
          />
          <PrimaryButton label="Explore facial zones" onPress={() => router.push('/zones')} />
          <SecondaryButton label="View full snapshot" onPress={() => router.push('/overview')} />
        </>
      )}
      <PrimaryButton
        label={
          route === 'live'
            ? 'New guided check-in'
            : demoReason === 'signed_out'
              ? 'Sign in for a live check-in'
              : 'Practice with a sample'
        }
        onPress={() => router.push(demoReason === 'signed_out' ? '/account' : '/consent')}
      />
      <SecondaryButton label="Compare photos" onPress={() => router.push('/compare')} />
      <SecondaryButton label="At-home techniques" onPress={() => router.push('/techniques')} />
      <SecondaryButton label="Privacy and deletion" onPress={() => router.push('/privacy')} />
    </Screen>
  );
}
