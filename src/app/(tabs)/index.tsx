import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { CalorieRing } from '@/components/ui/CalorieRing';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, pastels, radius, shadow, spacing } from '@/constants/theme';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { da } from '@/i18n/da';
import { getAiConnection } from '@/lib/ai/key-store';
import { calculateTdee } from '@/lib/energy';
import { formatNumber, roundKcal } from '@/lib/format';
import { sumSelected } from '@/lib/meal-plan/parse';
import { validateProfile } from '@/lib/profile-validation';
import { sumBurned } from '@/lib/training/training';

const t = da.home;

function timeOfDay(): 'morning' | 'day' | 'evening' {
  const h = new Date().getHours();
  return h < 10 ? 'morning' : h < 17 ? 'day' : 'evening';
}

/** Forsiden "I dag": kalorie-ring, coach og dagens måltider. */
export default function HomeScreen() {
  const { values, activity } = useProfile();
  const { plan, selected } = useMealPlan();
  const { entries: workouts } = useTraining();
  const profile = validateProfile(values);

  // Er der ingen AI forbundet, viser vi et kort med guiden (appen virker stadig uden).
  const [hasAi, setHasAi] = useState(true);
  useFocusEffect(
    useCallback(() => {
      getAiConnection().then((c) => setHasAi(c !== null));
    }, []),
  );
  const aiCard = hasAi ? null : (
    <View style={styles.aiCard}>
      <Text style={styles.cardTitleLeft}>✦ {da.ai.homeTitle}</Text>
      <Text style={styles.cardTextLeft}>{da.ai.homeText}</Text>
      <Link href="/ai" asChild>
        <Button label={da.ai.homeButton} variant="dark" />
      </Link>
    </View>
  );

  if (!profile.ok) {
    return (
      <Screen subtitle={t.greeting(timeOfDay())} title={t.title}>
        <View style={[styles.card, styles.center]}>
          <CalorieRing progress={0} value="–" caption={t.calories} accessibilityLabel={t.calories} />
          <Text style={styles.cardTitle}>{t.getStartedTitle}</Text>
          <Text style={styles.cardText}>{t.getStartedText}</Text>
          <Link href="/plan" asChild>
            <Button label={t.getStarted} style={styles.full} />
          </Link>
        </View>
        {aiCard}
      </Screen>
    );
  }

  // Dagsbehov for hverdagen + dagens loggede træning.
  const target = roundKcal(calculateTdee(profile.body, activity) + sumBurned(workouts).kcal);
  const totals = plan ? sumSelected(plan, selected) : null;

  return (
    <Screen subtitle={t.greeting(timeOfDay())} title={t.title}>
      <View style={[styles.card, styles.center]}>
        <View style={styles.cardRow}>
          <Text style={styles.small}>{t.calories}</Text>
          <Text style={styles.small}>{t.today}</Text>
        </View>
        <CalorieRing
          progress={totals ? totals.kcal / target : 0}
          value={formatNumber(totals ? totals.kcal : target)}
          caption={totals ? t.goal(formatNumber(target)) : da.tdee.unit}
          accessibilityLabel={
            totals ? `${totals.kcal} ${t.goal(String(target))} ${t.planned}` : `${target} ${da.tdee.unit}`
          }
        />
        <View style={styles.stats}>
          <Stat value={totals ? formatNumber(totals.kcal) : t.noPlanValue} label={t.planned} color={pastels[0]} />
          <Stat value={totals ? `${totals.proteinG} g` : '–'} label={t.protein} color={pastels[1]} />
          <Stat value={plan ? String(plan.meals.length) : '–'} label={t.meals} color={pastels[2]} />
        </View>
      </View>

      {aiCard}

      <View style={styles.coachCard}>
        <View style={styles.coachTop}>
          <Text style={styles.coachTitle}>✦ {t.coachTitle}</Text>
        </View>
        <View style={styles.coachRow}>
          <Text style={styles.coachText}>{plan ? t.coachTip : t.coachTipNoPlan}</Text>
          <Link href={plan ? '/coach' : { pathname: '/coach', params: { mode: 'plan' } }} asChild>
            <Pressable accessibilityRole="button" accessibilityLabel={da.coach.title} style={styles.coachButton}>
              <Text style={styles.arrow}>→</Text>
            </Pressable>
          </Link>
        </View>
      </View>

      {plan && totals && (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.section} accessibilityRole="header">
              {t.todaysMeals}
            </Text>
            <Link href="/plan" asChild>
              <Pressable accessibilityRole="link" style={styles.seeAll}>
                <Text style={styles.seeAllText}>{t.seeAll}</Text>
              </Pressable>
            </Link>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.meals}>
            {plan.meals.map((meal, i) => {
              const option = meal.options[selected[i] ?? 0] ?? meal.options[0];
              return (
                <View key={meal.slot} style={[styles.mealCard, { backgroundColor: pastels[i % pastels.length] }]}>
                  <Text style={styles.mealSlot}>
                    {da.plan.slots[meal.slot]}
                    {meal.time ? ` · ${meal.time}` : ''}
                  </Text>
                  <Text style={styles.mealName} numberOfLines={3}>
                    {option.name}
                  </Text>
                  <Pill label={`${formatNumber(option.kcal)} kcal`} />
                </View>
              );
            })}
          </ScrollView>
        </>
      )}
    </Screen>
  );
}

function Stat({ value, label, color }: { value: string; label: string; color: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: color }]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm, ...shadow },
  center: { alignItems: 'center' },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignSelf: 'stretch' },
  small: { fontSize: 13, color: colors.textMuted },
  cardTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  cardText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  full: { alignSelf: 'stretch' },
  aiCard: { backgroundColor: colors.lavender, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  cardTitleLeft: { fontSize: 17, fontWeight: '700' },
  cardTextLeft: { fontSize: 14, color: colors.textMuted, lineHeight: 21 },
  stats: { flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' },
  stat: { flex: 1, borderRadius: radius.sm, paddingVertical: spacing.sm, alignItems: 'center' },
  statValue: { fontSize: 15, fontWeight: '600' },
  statLabel: { fontSize: 12, color: colors.textMuted },
  coachCard: { backgroundColor: colors.ink, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  coachTop: { flexDirection: 'row', alignItems: 'center' },
  coachTitle: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  coachRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  coachText: { flex: 1, fontSize: 14, lineHeight: 21, color: '#FFFFFF' },
  coachButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrow: { fontSize: 20, fontWeight: '600' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  section: { fontSize: 18, fontWeight: '600' },
  seeAll: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  seeAllText: { fontSize: 14, fontWeight: '600', color: colors.accent },
  meals: { gap: spacing.sm, paddingRight: spacing.md },
  mealCard: { width: 160, borderRadius: radius.md, padding: 14, gap: spacing.sm },
  mealSlot: { fontSize: 12, color: colors.textMuted },
  mealName: { fontSize: 16, fontWeight: '600', lineHeight: 21 },
});
