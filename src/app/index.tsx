import { Link, Stack } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';

import { DetailLevelPicker } from '@/components/DetailLevelPicker';
import { DietPreferencesForm } from '@/components/DietPreferencesForm';
import { ProfileForm } from '@/components/ProfileForm';
import { TdeeCard } from '@/components/TdeeCard';
import { colors, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { da } from '@/i18n/da';
import { validateProfile } from '@/lib/profile-validation';

export default function Index() {
  const { values, setValues, activity, setActivity, diet, setDiet } = useProfile();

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
          <Link href="/plan" asChild>
            <Pressable accessibilityRole="button" style={styles.coachButton}>
              <Text style={styles.aiButtonText}>{da.plan.openButton}</Text>
            </Pressable>
          </Link>
          <Link href="/coach" asChild>
            <Pressable accessibilityRole="button" style={styles.coachButton}>
              <Text style={styles.aiButtonText}>{da.coach.openButton}</Text>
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
  // Én samlet stil: <Link asChild> (expo-router Slot) tillader ikke style-arrays.
  coachButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
});
