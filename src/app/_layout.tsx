import { Stack } from 'expo-router';

import { DetailLevelProvider } from '@/context/DetailLevelContext';

export default function RootLayout() {
  return (
    <DetailLevelProvider>
      <Stack />
    </DetailLevelProvider>
  );
}
