import { Stack } from 'expo-router';

import { DetailLevelProvider } from '@/context/DetailLevelContext';
import { MealPlanProvider } from '@/context/MealPlanContext';
import { ProfileProvider } from '@/context/ProfileContext';

export default function RootLayout() {
  return (
    <DetailLevelProvider>
      <ProfileProvider>
        <MealPlanProvider>
          <Stack />
        </MealPlanProvider>
      </ProfileProvider>
    </DetailLevelProvider>
  );
}
