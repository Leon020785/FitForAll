import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';

import { IntroSplash } from '@/components/IntroSplash';
import { useEffect, useState } from 'react';

import { AppErrorBoundary } from '@/components/AppErrorBoundary';
import { colors, isDark } from '@/constants/theme';
// Definerer GPS-opgaven til ture i baggrunden, så snart appen starter.
import '@/lib/gps/background';
import { DetailLevelProvider } from '@/context/DetailLevelContext';
import { FoodLogProvider } from '@/context/FoodLogContext';
import { MealPlanProvider } from '@/context/MealPlanContext';
import { TrainingProvider } from '@/context/TrainingContext';
import { ProfilePersistence } from '@/context/ProfilePersistence';
import { ProfileProvider } from '@/context/ProfileContext';
import { subscribeLanguage } from '@/i18n';
import { useReminders } from '@/hooks/useReminders';
import { resetShareSettings } from '@/hooks/useShareSettings';
import { resetGuide } from '@/hooks/useGuide';
import { resetDiscover } from '@/hooks/useDiscover';
import { resetSteps } from '@/hooks/useSteps';
import { resetWater } from '@/hooks/useWater';
import { resetSleep } from '@/hooks/useSleep';
import { resetSupplements } from '@/hooks/useSupplements';
import { resetEvents } from '@/hooks/useEvents';
import { startUsageTracking } from '@/lib/ai/usage-store';
import { subscribeDataReset } from '@/lib/privacy';

startUsageTracking();

SplashScreen.preventAutoHideAsync();

/** Expo Router viser denne skærm, hvis en skærm går ned. */
export { AppErrorBoundary as ErrorBoundary };

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });
  // Tegn alle skærme forfra, når sproget skifter (data i providers bevares).
  const [languageVersion, setLanguageVersion] = useState(0);
  useEffect(() => subscribeLanguage(() => setLanguageVersion((v) => v + 1)), []);
  useReminders();
  // Efter "Slet alle mine data" starter alle providers forfra med tomme data.
  const [dataVersion, setDataVersion] = useState(0);
  useEffect(
    () =>
      subscribeDataReset(() => {
        resetShareSettings();
        resetSteps();
        resetDiscover();
        resetGuide();
        resetWater();
        resetSleep();
        resetSupplements();
        resetEvents();
        setDataVersion((v) => v + 1);
      }),
    [],
  );

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <DetailLevelProvider key={dataVersion}>
      <ProfileProvider>
        <ProfilePersistence>
          <MealPlanProvider>
            <FoodLogProvider>
              <TrainingProvider>
                {/* Vi tegner selv toppen på hver skærm (Screen), så standard-headeren er slået fra. */}
                <StatusBar style={isDark ? 'light' : 'dark'} />
                <Stack key={languageVersion} screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }} />
                <IntroSplash />
              </TrainingProvider>
            </FoodLogProvider>
          </MealPlanProvider>
        </ProfilePersistence>
      </ProfileProvider>
    </DetailLevelProvider>
  );
}
