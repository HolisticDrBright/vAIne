import { PropsWithChildren } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, usePathname } from 'expo-router';
import { colors, fonts, radius, shadows } from '@/theme';

type ScreenProps = PropsWithChildren<{
  title: string;
  back?: boolean;
  scroll?: boolean;
}>;

export function Screen({ title, back = false, scroll = true, children }: ScreenProps) {
  const path = usePathname();
  const tabs = [['Today','/'], ['My skin','/skin'], ['Scan','/scan'], ['Shelf','/shelf'], ['Progress','/timeline']] as const;
  const body = <View style={styles.content}>{children}</View>;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={back ? 'Go back' : 'Privacy settings'}
          style={styles.headerButton}
          onPress={back ? () => router.canGoBack() ? router.back() : router.replace('/') : () => router.push('/privacy')}
        >
          <Text style={styles.headerIcon}>{back ? '‹' : '⚙'}</Text>
        </Pressable>
        <Text style={styles.headerTitle}>{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Open coach" style={styles.headerButton} onPress={() => router.navigate('/coach')}><Text style={styles.headerIcon}>?</Text></Pressable>
      </View>
      {scroll ? <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>{body}</ScrollView> : body}
      {scroll && !['/processing','/capture','/consent','/routine-intake'].includes(path) && (
        <View style={{ flexDirection: 'row', backgroundColor: colors.cream, borderTopWidth: 1, borderColor: colors.line }}>
          {tabs.map(([label, href]) => <Pressable key={href} accessibilityRole="tab" accessibilityState={{ selected: path === href }} onPress={() => router.navigate(href)} style={{ flex: 1, minHeight: 54, justifyContent: 'center', backgroundColor: path === href ? colors.sageWash : colors.cream }}>
            <Text style={{ color: path === href ? colors.oliveDark : colors.muted, fontWeight: path === href ? '800' : '500', textAlign: 'center', fontSize: 13 }}>{label}</Text>
          </Pressable>)}
        </View>
      )}
    </SafeAreaView>
  );
}

export function LegalNote() {
  return <Text style={styles.legal}>♢  Cosmetic observations, not a diagnosis</Text>;
}

export function PrimaryButton({ label, onPress, disabled = false }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      style={({ pressed }) => [styles.primary, disabled && styles.disabled, pressed && !disabled && styles.pressed]}
      onPress={onPress}
    >
      <Text style={styles.primaryText}>{label}  →</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" style={({ pressed }) => [styles.secondary, pressed && styles.pressed]} onPress={onPress}>
      <Text style={styles.secondaryText}>{label}</Text>
    </Pressable>
  );
}

export function InfoCard({ title, body, tone = 'gold' }: { title: string; body: string; tone?: 'gold' | 'green' | 'lilac' }) {
  const toneColor = tone === 'green' ? colors.green : tone === 'lilac' ? colors.lilac : colors.gold;
  return (
    <View style={[styles.info, { borderColor: `${toneColor}44`, backgroundColor: `${toneColor}12` }]}>
      <Text style={[styles.infoTitle, { color: toneColor }]}>{title}</Text>
      <Text style={styles.infoBody}>{body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ink },
  header: { height: 62, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: `${colors.line}55`, backgroundColor: colors.cream },
  headerButton: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  headerIcon: { color: colors.oliveDark, fontSize: 22 },
  headerTitle: { color: colors.text, fontSize: 19, fontFamily: fonts.display, fontWeight: '400' },
  scroll: { paddingBottom: 34 },
  content: { padding: 20, gap: 14, width: '100%', maxWidth: 480, alignSelf: 'center' },
  legal: { color: colors.muted, textAlign: 'center', fontSize: 13, lineHeight: 18, marginTop: 4, backgroundColor: `${colors.white}99`, borderWidth: 1, borderColor: `${colors.line}88`, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 7, alignSelf: 'center', overflow: 'hidden' },
  primary: { backgroundColor: colors.blue, minHeight: 54, justifyContent: 'center', alignItems: 'center', borderRadius: radius.pill, marginTop: 4, ...shadows.card },
  primaryText: { color: colors.white, fontWeight: '700', fontSize: 14 },
  secondary: { minHeight: 52, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.gold, backgroundColor: `${colors.white}AA`, justifyContent: 'center', alignItems: 'center' },
  secondaryText: { color: colors.text, fontSize: 14, fontWeight: '600' },
  pressed: { opacity: 0.78, transform: [{ scale: 0.99 }] },
  disabled: { opacity: 0.42 },
  info: { padding: 15, borderRadius: radius.medium, borderWidth: 1, ...shadows.card },
  infoTitle: { fontWeight: '700', fontSize: 12 },
  infoBody: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 5 },
});
