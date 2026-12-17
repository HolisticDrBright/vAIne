import { type ReactNode, useEffect } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import type { ErrorBoundaryProps } from 'expo-router';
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

export function ErrorBoundary({retry}: ErrorBoundaryProps) {
  return (
    <View style={{flex:1,backgroundColor:'#F6F3EA',justifyContent:'center',padding:32,gap:18}}>
      <Text style={{fontSize:30,color:'#293624'}}>vAIne</Text>
      <Text style={{fontSize:17,color:'#293624'}}>This screen could not open. Please try again.</Text>
      <Pressable accessibilityRole="button" onPress={()=>void retry()} style={{padding:16,backgroundColor:'#426642',borderRadius:28}}>
        <Text style={{color:'white',textAlign:'center'}}>Try again</Text>
      </Pressable>
    </View>
  );
}

export default function RootLayout() {
  useEffect(() => {
    try { installForegroundReminderHandler(); }
    catch { console.warn('Reminders unavailable'); }
  }, []);
  return (
    <AuthProvider>
      <StatusBar style={dark?'light':'dark'} />
      <Stack layout={renderJourney} screenOptions={{ headerShown:false,contentStyle:{backgroundColor:colors.ink},animation:'slide_from_right' }}/>
    </AuthProvider>
  );
}

// Register the navigator on the first render, even during session restoration.
// Keep account-specific state beneath the navigator and isolated by owner.
function renderJourney({children}:{children:ReactNode}) {
  return <AccountJourney>{children}</AccountJourney>;
}

function AccountJourney({children}:{children:ReactNode}) {
  const {auth}=useAuth();
  if(auth.status==='unknown'||auth.status==='restoring') {
    return (
      <View style={{flex:1,backgroundColor:colors.ink,alignItems:'center',justifyContent:'center',gap:16}}>
        <Text style={{fontSize:36,color:colors.text}}>vAIne</Text>
        <ActivityIndicator color={colors.oliveDark}/>
        <Text accessibilityRole="text" style={{color:colors.text}}>Opening your profile…</Text>
      </View>
    );
  }
  return (
    <LocalProfileProvider key={auth.account?.userId ?? 'guest'}>
      <FaceDetectorProvider>
        <CaptureSessionProvider>
          <ProgressBaselineProvider>
            <AnalysisRuntime>
              <RoutineProfileProvider>{children}</RoutineProfileProvider>
            </AnalysisRuntime>
          </ProgressBaselineProvider>
        </CaptureSessionProvider>
      </FaceDetectorProvider>
    </LocalProfileProvider>
  );
}
