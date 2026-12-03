import {
  Poppins_400Regular,
  Poppins_500Medium,
  Poppins_600SemiBold,
  Poppins_700Bold,
  useFonts,
} from '@expo-google-fonts/poppins';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { DetailLevelProvider } from '@/context/DetailLevelContext';
import { FoodLogProvider } from '@/context/FoodLogContext';
import { MealPlanProvider } from '@/context/MealPlanContext';
import { TrainingProvider } from '@/context/TrainingContext';
import { ProfilePersistence } from '@/context/ProfilePersistence';
import { ProfileProvider } from '@/context/ProfileContext';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded] = useFonts({ Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync();
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <DetailLevelProvider>
      <ProfileProvider>
        <ProfilePersistence>
          <MealPlanProvider>
            <FoodLogProvider>
              <TrainingProvider>
                {/* Vi tegner selv toppen på hver skærm (Screen), så standard-headeren er slået fra. */}
                <Stack screenOptions={{ headerShown: false }} />
              </TrainingProvider>
            </FoodLogProvider>
          </MealPlanProvider>
        </ProfilePersistence>
      </ProfileProvider>
    </DetailLevelProvider>
  );
}
