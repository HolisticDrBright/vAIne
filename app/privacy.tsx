import { clearLegacyProfile } from '@/services/localProfileStorage';
import { deleteLegacyPhotos } from '@/services/progressBaselineStorage';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { InfoCard, LegalNote, Screen, SecondaryButton } from '@/components/AppChrome';
import { useAnalysisSession } from '@/state/AnalysisSessionContext';
import { useCaptureSession } from '@/state/CaptureSessionContext';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { useRoutineProfile } from '@/state/RoutineProfileContext';
import { useProgressBaseline } from '@/state/ProgressBaselineContext';
import { formatReminderTime } from '@/domain/profile/checkInReminder';
import { checkInReminderService } from '@/services/checkInReminderService';
import { colors, fonts, radius, shadows } from '@/theme';

export default function PrivacyScreen() {
  const { analysis, resetAnalysis } = useAnalysisSession();
  const { session, clearSession } = useCaptureSession();
  const { routineProfile } = useRoutineProfile();
  const { profile, forgetProfile } = useLocalProfile();
  const { baseline, clearBaseline } = useProgressBaseline();
  const hasLocalData = Boolean(
    profile.experiment ||
      profile.program ||
      profile.uses?.length ||
      session.captures.length ||
      baseline ||
      analysis.result ||
      routineProfile ||
      profile.lastCheckIn ||
      profile.consentDefaults ||
      profile.reminder ||
      profile.planLog ||
      profile.productDecisions ||
      profile.shelf?.length ||
      profile.timeline?.length,
  );
  const controls = [
    [
      'Analysis consent',
      session.consent?.analysis ? 'ON' : 'OFF',
      'Required before starting a local capture session.',
    ],
    [
      'Temporary device storage',
      session.consent?.temporaryDeviceStorage ? 'ON' : 'OFF',
      `${session.captures.length} temporary photo${session.captures.length === 1 ? '' : 's'} currently referenced by this session.`,
    ],
    [
      'Progress tracking',
      baseline ? 'SAVED' : session.consent?.progressTracking ? 'ON' : 'OFF',
      baseline
        ? 'Your baseline and any saved follow-ups are stored in this app until you delete them.'
        : 'No longer-term progress baseline is stored.',
    ],
    ['Research use', 'OFF', 'Unavailable in this beta and always separate.'],
    [
      'Routine answers',
      routineProfile ? 'SAVED' : 'OFF',
      routineProfile
        ? `Your safety, budget${routineProfile.productInterests?.length || routineProfile.productInterestMode === 'auto' ? ', and shopping-list' : ''} answers are saved on this device so you do not repeat them each check-in.`
        : 'No routine answers are saved on this device.',
    ],
    [
      'Last check-in',
      profile.lastCheckIn ? 'SAVED' : 'OFF',
      profile.lastCheckIn
        ? 'The last validated, photo-free result (scores and observations only) is saved on this device.'
        : 'No check-in result is saved on this device.',
    ],
    [
      'Daily reminder',
      profile.reminder?.enabled ? 'ON' : 'OFF',
      profile.reminder?.enabled
        ? `A local notification at ${formatReminderTime(profile.reminder.hour, profile.reminder.minute)} with fixed wording that never mentions your skin. No push token or server is involved.`
        : 'No reminder is scheduled on this device.',
    ],
    [
      'Plan days',
      profile.planLog?.completedDays.length ? 'SAVED' : 'OFF',
      profile.planLog?.completedDays.length
        ? `${profile.planLog.completedDays.length} calendar date${profile.planLog.completedDays.length === 1 ? '' : 's'} on which you marked the plan done, used only for the streak count.`
        : 'No plan days are recorded on this device.',
    ],
    [
      'My shelf and timeline',
      profile.shelf?.length || profile.timeline?.length ? 'SAVED' : 'OFF',
      'Shelf entries, product use, programs, trials, lifestyle logs and reflections stay on this device. Delete local data below to erase them.',
    ],
    [
      'Product choices',
      profile.productDecisions ? 'SAVED' : 'OFF',
      profile.productDecisions
        ? `${profile.productDecisions.inProtocol.length} product${profile.productDecisions.inProtocol.length === 1 ? '' : 's'} in your protocol and ${profile.productDecisions.notForMe.length} set aside, stored as product ids only and used solely to order your routine.`
        : 'No product choices are saved on this device.',
    ],
  ] as const;

  const deleteSession = async () => {
    await clearSession();
    await clearBaseline();
    resetAnalysis();
    await checkInReminderService.cancel();
    await forgetProfile();
    router.replace('/');
  };

  return (
    <Screen title="Privacy controls" back>
      <Text style={styles.title}>Your image is personal.</Text>
      <Text style={styles.subtitle}>
        This beta keeps check-in photos in temporary app cache. A progress baseline is copied into longer-term
        app storage only after optional consent and a second confirmation. On-device face detection may run to
        align facial-zone views: it does not identify you, its geometry stays in memory only, and it is
        deleted with the check-in. Routine answers and the last photo-free result are remembered on this
        device and deleted below. When live analysis is enabled and you consent, the app sends photos to the
        analysis service and its vision provider. The vAIne service handles the photos in memory for that
        request; the photo-free result is kept in your account and removed with account deletion. The beta has
        no analytics, advertising, or research pipeline.
      </Text>
      <View style={styles.list}>
        {controls.map(([title, status, body]) => (
          <View key={title} style={styles.row}>
            <View style={[styles.status, status !== 'OFF' && styles.statusOn]}>
              <Text style={styles.statusText}>{status}</Text>
            </View>
            <View style={styles.copy}>
              <Text style={styles.rowTitle}>{title}</Text>
              <Text style={styles.rowBody}>{body}</Text>
            </View>
          </View>
        ))}
      </View>
      <InfoCard
        title="Deletion is immediate"
        body="Delete this profile’s local data to remove temporary check-in photos (including optional close-ups), any saved baseline photos, in-memory face-alignment geometry, the remembered check-in result, today’s area checklists, your saved score history, cabinet, routine answers, and your product choices. An account, if you have one, is separate and is deleted from the account screen."
        tone="green"
      />
      <SecondaryButton
        label={hasLocalData ? 'Delete this profile’s local data' : 'No local vAIne data to delete'}
        onPress={() => {
          if (hasLocalData) void deleteSession();
        }}
      />
      <LegalNote />
      <SecondaryButton
        label="Erase unassigned data from older versions"
        onPress={() =>
          Alert.alert(
            'Erase old device data?',
            'Older versions shared one local profile and photo baseline. Only continue if you can permanently erase that shared data. Current profiles are unaffected.',
            [
              { text: 'Cancel' },
              {
                text: 'Erase',
                style: 'destructive',
                onPress: () => {
                  void Promise.all([clearLegacyProfile(), deleteLegacyPhotos()])
                    .then(() => Alert.alert('Old data cleared'))
                    .catch(() => Alert.alert('Cleanup incomplete', 'Try again.'));
                },
              },
            ],
          )
        }
      />
      <InfoCard title="Using vAIne" body="vAIne describes cosmetic appearance. It cannot diagnose a condition or verify a product is safe for you. Confirm the current package ingredients. Keep your account private and use only your own photos. Optional purchases are handled by the retailer under its terms."/>
      <InfoCard title="Photo processing" body="With your permission, live check-ins send images through the vAIne backend to Anthropic. The app saves the photo-free result to your account. Device backups may include photos you explicitly save. Guest data can be seen by other users of this device."/>
      <InfoCard title="Commercial relationships" body="vAIne may receive commission when you follow an affiliate link and buy a product. Commission does not influence matching. Prices, formulas and availability may change. Contact info@holisticdrbright.com for privacy or support requests."/>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 29, fontWeight: '400' },
  subtitle: { color: colors.muted, fontSize: 14, lineHeight: 21 },
  list: {
    backgroundColor: colors.panel,
    borderRadius: radius.large,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.line,
    ...shadows.card,
  },
  row: { padding: 16, flexDirection: 'row', gap: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  status: {
    width: 42,
    height: 28,
    borderRadius: radius.pill,
    backgroundColor: colors.panelSoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusOn: { backgroundColor: `${colors.green}22` },
  statusText: { color: colors.gold, fontSize: 9, fontWeight: '700' },
  copy: { flex: 1 },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: '700' },
  rowBody: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 4 },
});
