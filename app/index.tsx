import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { Today } from '@/components/Today';
import { BotanicalAccent } from '@/components/BotanicalAccent';
import { InfoCard, LegalNote, Screen } from '@/components/AppChrome';
import { useAnalysisSession } from '@/state/AnalysisSessionContext';
import { useAnalysisRuntime } from '@/state/AnalysisRuntime';
import { useAuth } from '@/state/AuthContext';
import { useLocalProfile } from '@/state/LocalProfileContext';
import { useRoutineProfile } from '@/state/RoutineProfileContext';
import { computeStreak, emptyPlanLog, toDateKey } from '@/domain/profile/planStreak';
import { colors, fonts, radius, shadows } from '@/theme';

const homePortrait = require('../assets/home-portrait-woman.jpg');

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'earlier';
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

function ShortcutButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]} onPress={onPress}>
      <Text style={styles.shortcutText}>{label}</Text>
      <Text style={styles.shortcutArrow}>→</Text>
    </Pressable>
  );
}

export default function ScanSelectionScreen() {
  const { profile, status } = useLocalProfile();
  const { analysis } = useAnalysisSession();
  const { routineProfile } = useRoutineProfile();
  const { auth } = useAuth();
  const { route: analysisRoute, demoReason } = useAnalysisRuntime();
  const remembered = status === 'ready' && (profile.lastCheckIn !== null || routineProfile !== null);
  const streak = computeStreak(profile.planLog ?? emptyPlanLog, toDateKey(new Date()));
  const lastCheckIn = profile.lastCheckIn;
  const canOpenResults = analysis.status === 'ready' && analysis.result !== null;

  return (
    <Screen title="Skin Longevity">
      {auth.status==='signed_out' && auth.errorMessage && <InfoCard title="Guest mode" body={auth.errorMessage}/>}
      <View style={styles.intro}>
        <Text style={styles.eyebrow}>{remembered ? 'WELCOME BACK' : 'YOUR DAILY SKIN RITUAL'}</Text>
        <Text accessibilityRole="header" style={styles.title}>{remembered ? 'Your routine today' : 'Start your first skin check-in.'}</Text>
        <Text style={styles.subtitle}>{remembered
          ? 'Follow your plan, log a change or review your week.'
          : 'Review consent before a live check-in. Sample results are fictional.'}</Text>
      </View>

      <Today />
      {!remembered ? <ShortcutButton label="See a sample without photos" onPress={() => router.push('/sample')} /> : null}
      <ShortcutButton label="Area routines and devices" onPress={()=>router.push('/area-care')} />
      <ShortcutButton label="Skin longevity dashboard" onPress={() => router.push('/longevity')} />
      <ShortcutButton label="Search the entire catalog" onPress={()=>router.push('/directory')} />
      <ShortcutButton label="My skincare cabinet" onPress={() => router.push('/shelf')} />
      <ShortcutButton label="Ask about my routine" onPress={() => router.push('/coach')} />
      <ShortcutButton label="Guided programs and product trials" onPress={() => router.push('/programs')} />
      {remembered ? (
        <View style={styles.memoryCard}>
          <View style={styles.memoryHeading}>
            <Text style={styles.memoryEyebrow}>REMEMBERED ON THIS DEVICE</Text>
            {auth.status === 'signed_in' ? <Text style={styles.memoryBadge}>SIGNED IN</Text> : null}
          </View>
          <Text style={styles.memoryTitle}>
            {lastCheckIn ? `Last check-in ${formatDate(lastCheckIn.completedAtIso)}` : 'Routine preferences saved'}
          </Text>
          <Text style={styles.memoryBody}>
            {lastCheckIn
              ? `${lastCheckIn.mode === 'synthetic_demo' ? 'Fictional sample snapshot' : 'Your analysis'} scored ${lastCheckIn.result.appearanceScores.overall}/100. ${routineProfile ? 'Your routine answers are saved, so today’s routine is one tap away.' : 'Answer a short safety check to build today’s routine.'}`
              : 'Your routine answers are saved. Start a check-in to build today’s routine from the product list.'}
          </Text>
          {canOpenResults ? <ShortcutButton label="View last snapshot" onPress={() => router.push('/overview')} /> : null}
          {streak.current > 0 ? <Text style={styles.memoryStreak}>{streak.doneToday ? `✓ Today’s plan done · ${streak.current}-day streak` : `${streak.current}-day streak · today’s plan is still open`}</Text> : null}
          {canOpenResults ? <ShortcutButton label={routineProfile ? 'Today’s plan' : 'Build today’s routine'} onPress={() => router.push(routineProfile ? '/routine' : '/routine-intake')} /> : null}
          <ShortcutButton label={profile.reminder?.enabled ? 'Daily reminder (on)' : 'Set a daily reminder'} onPress={() => router.push('/reminder')} />
          <ShortcutButton label="Browse the product list" onPress={() => router.push('/products')} />
          <ShortcutButton label="At-home techniques" onPress={() => router.push('/techniques')} />
        </View>
      ) : null}

      <View style={styles.heroWrap}>
        <View style={styles.botanical}><BotanicalAccent /></View>
        <View style={styles.portraitRing}>
          <View style={styles.portraitInner}>
            <Image
              accessibilityLabel="Synthetic woman portrait"
              source={homePortrait}
              style={styles.portraitImage}
            />
          </View>
        </View>
        <Pressable
          accessibilityRole="button"
          style={({ pressed }) => [styles.startCard, pressed && styles.pressed]}
          onPress={() => router.push(demoReason === 'signed_out' ? '/account' : '/consent')}
        >
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.startTitle}>{demoReason === 'signed_out' ? 'Sign in' : analysisRoute === 'live' ? 'Review consent' : 'Explore a sample'}</Text>
            <Text style={styles.startSubtitle}>{demoReason === 'signed_out'
              ? 'For a live check-in'
              : analysisRoute === 'live'
                ? 'Before using your camera'
                : remembered ? 'New sample check-in' : 'Try sample check-in'}</Text>
          </View>
          <View style={styles.arrowCircle}><Text style={styles.arrow}>→</Text></View>
        </Pressable>
      </View>

      {!remembered ? (
        <Pressable accessibilityRole="button" style={styles.privacyLink} onPress={() => router.push('/products')}>
          <Text style={styles.privacyText}>Browse the product list  →</Text>
        </Pressable>
      ) : null}
      <Pressable accessibilityRole="button" style={styles.privacyLink} onPress={() => router.push('/account')}>
        <Text style={styles.privacyText}>{auth.status === 'signed_in' ? 'Account (signed in)  →' : 'Account and sign-in  →'}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" style={styles.privacyLink} onPress={() => router.push('/privacy')}>
        <Text style={styles.privacyText}>Privacy controls and local data deletion  →</Text>
      </Pressable>
      <LegalNote />
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { alignItems: 'center', gap: 7, paddingHorizontal: 20 },
  eyebrow: { color: colors.green, fontSize: 13, letterSpacing: 1.4, fontWeight: '800' },
  title: { color: colors.text, fontFamily: fonts.display, fontSize: 24, lineHeight: 31, fontWeight: '400', textAlign: 'center', maxWidth: 310 },
  subtitle: { color: colors.muted, fontSize: 12, lineHeight: 18, textAlign: 'center', maxWidth: 300 },
  memoryCard: { borderRadius: radius.large, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.cream, padding: 16, gap: 8, ...shadows.card },
  memoryHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  memoryEyebrow: { color: colors.gold, fontSize: 13, letterSpacing: 1.1, fontWeight: '800' },
  memoryBadge: { color: colors.green, fontSize: 13, letterSpacing: 0.6, fontWeight: '800' },
  memoryTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 19 },
  memoryBody: { color: colors.muted, fontSize: 12, lineHeight: 17 },
  memoryStreak: { color: colors.green, fontSize: 13, fontWeight: '700', marginTop: 2 },
  shortcut: { minHeight: 44, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.panel, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 },
  shortcutText: { flexShrink: 1, color: colors.text, fontSize: 13, fontWeight: '600' },
  shortcutArrow: { color: colors.oliveDark, fontSize: 16 },
  heroWrap: { alignItems: 'center', paddingTop: 3, marginTop: 2 },
  botanical: { position: 'absolute', right: -6, top: -5 },
  portraitRing: { width: 220, height: 220, borderRadius: 110, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.panel, padding: 7, ...shadows.card },
  portraitInner: { flex: 1, borderRadius: 103, overflow: 'hidden', alignItems: 'center', justifyContent: 'flex-end', backgroundColor: colors.sageWash },
  portraitImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  startCard: { width: '92%', maxWidth: 340, minHeight: 72, paddingVertical: 12, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold, backgroundColor: colors.cream, marginTop: -16, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', ...shadows.card },
  startTitle: { color: colors.text, fontFamily: fonts.display, fontSize: 16 },
  startSubtitle: { color: colors.text, fontSize: 13, marginTop: 3 },
  arrowCircle: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sageWash },
  arrow: { color: colors.oliveDark, fontSize: 18 },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  privacyLink: { minHeight: 48, justifyContent: 'center', alignItems: 'center' },
  privacyText: { color: colors.green, fontSize: 13, fontWeight: '600' },
});
