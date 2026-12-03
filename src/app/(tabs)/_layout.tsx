import { Redirect, Tabs } from 'expo-router';

import { TabBar } from '@/components/ui/TabBar';
import { hasSeenOnboarding } from '@/lib/onboarding';

/** Bundmenuen: I dag · Kostplan · Træning · Coach · Profil. */
export default function TabsLayout() {
  // Første gang: vis velkomstskærmene før appen.
  if (!hasSeenOnboarding()) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      screenOptions={{ headerShown: false }}
      tabBar={(props) => <TabBar state={props.state} navigateToTab={props.navigateToTab} />}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="plan" />
      <Tabs.Screen name="training" />
      <Tabs.Screen name="coach" />
      <Tabs.Screen name="profile" />
    </Tabs>
  );
}
