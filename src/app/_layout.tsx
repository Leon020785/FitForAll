import { Stack } from 'expo-router';

import { DetailLevelProvider } from '@/context/DetailLevelContext';
import { MealPlanProvider } from '@/context/MealPlanContext';
import { ProfilePersistence } from '@/context/ProfilePersistence';
import { ProfileProvider } from '@/context/ProfileContext';

export default function RootLayout() {
  return (
    <DetailLevelProvider>
      <ProfileProvider>
        <ProfilePersistence>
          <MealPlanProvider>
            <Stack />
          </MealPlanProvider>
        </ProfilePersistence>
      </ProfileProvider>
    </DetailLevelProvider>
  );
}
