import { Redirect, Tabs } from 'expo-router';
import { useEffect, useState } from 'react';

import { TabBar } from '@/components/ui/TabBar';
import { WhatsNewModal } from '@/components/WhatsNewModal';
import { showUnseenNews } from '@/hooks/useWhatsNew';
import { hasSeenOnboarding } from '@/lib/onboarding';
import { hasSeenPrivacy } from '@/lib/privacy';
import { takeReopenTab } from '@/lib/restart';

/** Bundmenuen: I dag · Kostplan · Træning · Coach · Profil. */
export default function TabsLayout() {
  const ready = hasSeenOnboarding() && hasSeenPrivacy();
  const [reopen] = useState(takeReopenTab);
  // "Nyt i FitForAll": én gang pr. nyhed, når appen er klar.
  useEffect(() => {
    if (ready) showUnseenNews();
  }, [ready]);
  // Første gang: vis velkomstskærmene før appen.
  if (!hasSeenOnboarding()) return <Redirect href="/onboarding" />;
  // Derefter (også for eksisterende brugere): én gang "Sikkerhed og privatliv".
  if (!hasSeenPrivacy()) return <Redirect href={{ pathname: '/privacy', params: { intro: '1' } }} />;
  // Efter skift af tema genstarter appen – så lander man i Profil igen.
  if (reopen) return <Redirect href="/profile" />;
  return (
    <>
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
      <WhatsNewModal />
    </>
  );
}
