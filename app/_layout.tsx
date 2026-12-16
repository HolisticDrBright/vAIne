import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { dark } from '@/appearance';
import { colors } from '@/theme';
import { AuthProvider, useAuth } from '@/state/AuthContext';
import { LocalProfileProvider } from '@/state/LocalProfileContext';
import { CaptureSessionProvider } from '@/state/CaptureSessionContext';
import { AnalysisRuntime } from '@/state/AnalysisRuntime';
import { FaceDetectorProvider } from '@/state/FaceDetectorContext';
import { RoutineProfileProvider } from '@/state/RoutineProfileContext';
import { ProgressBaselineProvider } from '@/state/ProgressBaselineContext';
import { installForegroundReminderHandler } from '@/services/checkInReminderService';

// A reminder that fires while the app is open shows as a quiet banner.
installForegroundReminderHandler();

export default function RootLayout() {
  return (
    <AuthProvider>
      <AccountJourney />
    </AuthProvider>
  );
}

function AccountJourney() {
  const { auth } = useAuth();
  if (auth.status === 'unknown' || auth.status === 'restoring') return null;
  return (
    <LocalProfileProvider key={auth.account?.userId ?? 'guest'}>
    <FaceDetectorProvider>
    <CaptureSessionProvider>
      <ProgressBaselineProvider>
        <AnalysisRuntime>
          <RoutineProfileProvider>
            <StatusBar style={dark?'light':'dark'} />
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ink }, animation: 'slide_from_right' }} />
          </RoutineProfileProvider>
        </AnalysisRuntime>
      </ProgressBaselineProvider>
    </CaptureSessionProvider>
    </FaceDetectorProvider>
    </LocalProfileProvider>
  );
}
