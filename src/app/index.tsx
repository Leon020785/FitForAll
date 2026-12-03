import { Link, Stack } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { DetailLevelPicker } from '@/components/DetailLevelPicker';
import { DietPreferencesForm } from '@/components/DietPreferencesForm';
import { ProfileForm } from '@/components/ProfileForm';
import { TdeeCard } from '@/components/TdeeCard';
import { colors, spacing } from '@/constants/theme';
import { da } from '@/i18n/da';
import type { DietPreferences } from '@/lib/diet';
import type { ActivityLevel } from '@/lib/energy';
import { validateProfile, type ProfileFormValues } from '@/lib/profile-validation';

const emptyProfile: ProfileFormValues = { sex: null, age: '', height: '', weight: '' };

export default function Index() {
  const [values, setValues] = useState<ProfileFormValues>(emptyProfile);
  const [activity, setActivity] = useState<ActivityLevel>('light');
  const [diet, setDiet] = useState<DietPreferences>({ diet: 'omnivore', excludedFoods: [] });

  // Valideres ved hver ændring, så tallet opdaterer sig, mens man skriver.
  const result = validateProfile(values);

  return (
    <>
      <Stack.Screen options={{ title: da.tdee.screenTitle }} />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          // iOS: skub indholdet ned under titellinjen, så intet gemmer sig bag den
          contentInsetAdjustmentBehavior="automatic"
        >
          <Link href="/ai" asChild>
            <Pressable accessibilityRole="button" style={styles.aiButton}>
              <Text style={styles.aiButtonText}>{da.ai.openButton}</Text>
            </Pressable>
          </Link>
          <DetailLevelPicker />
          <ProfileForm
            values={values}
            onChange={setValues}
            activity={activity}
            onActivityChange={setActivity}
            errors={result.ok ? {} : result.errors}
          />
          <DietPreferencesForm value={diet} onChange={setDiet} />
          {result.ok ? (
            <TdeeCard body={result.body} activity={activity} />
          ) : (
            <Text style={styles.hint}>{da.profile.fillInHint}</Text>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.lg, paddingBottom: 48 },
  hint: { fontSize: 16, color: colors.textMuted },
  aiButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
});
