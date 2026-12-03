import { Stack } from 'expo-router';

import { DetailLevelProvider } from '@/context/DetailLevelContext';
import { ProfileProvider } from '@/context/ProfileContext';

export default function RootLayout() {
  return (
    <DetailLevelProvider>
      <ProfileProvider>
        <Stack />
      </ProfileProvider>
    </DetailLevelProvider>
  );
}
