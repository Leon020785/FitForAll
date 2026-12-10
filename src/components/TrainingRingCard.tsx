import { StyleSheet, View } from 'react-native';

import { ActivityRing } from '@/components/ui/ActivityRing';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { useStepBurn } from '@/hooks/useSteps';
import { tr } from '@/i18n';
import { dailyMinutesGoal, dailyStepGoal, minutesByType } from '@/lib/activity-ring';
import { isMinor } from '@/lib/age';
import { validateProfile } from '@/lib/profile-validation';

/** Kort med træningsringen: dagens minutter pr. slags træning og skridt. */
export function TrainingRingCard({ size = 200 }: { size?: number }) {
  const { values } = useProfile();
  const { entries } = useTraining();
  const { steps, on } = useStepBurn();
  const profile = validateProfile(values);
  const age = profile.ok ? profile.body.ageYears : null;
  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        {tr.activityRing.card}
      </Text>
      <ActivityRing
        size={size}
        byType={minutesByType(entries)}
        minutesGoal={dailyMinutesGoal(age !== null && isMinor(age))}
        steps={on ? steps : null}
        stepGoal={dailyStepGoal(age)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm, alignItems: 'center' },
  title: { alignSelf: 'flex-start', fontSize: 17, fontWeight: '700' },
});
