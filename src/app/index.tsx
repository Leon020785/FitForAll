import { Stack } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import { TdeeCard } from '@/components/TdeeCard';
import { colors, spacing } from '@/constants/theme';
import { da } from '@/i18n/da';
import type { BodyInput } from '@/lib/energy';

// Midlertidig eksempelprofil (kvinden fra produktdokumentationen).
// Erstattes af brugerens rigtige profil, når opstarten (#3, #8) er bygget.
const demoBody: BodyInput = { sex: 'female', weightKg: 70, heightCm: 165, ageYears: 50 };

export default function Index() {
  return (
    <>
      <Stack.Screen options={{ title: da.tdee.screenTitle }} />
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <TdeeCard body={demoBody} activity="light" />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md },
});
