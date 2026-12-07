import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { setGuideGoal, setGuideHidden, useGuide, useGuideHistory } from '@/hooks/useGuide';
import { tr } from '@/i18n';
import { goalsFor, guideSteps, type GuideSignals, type GuideStep } from '@/lib/guide';

/** Hvor hvert skridt fører hen. */
const STEP_HREF: Record<GuideStep, Href> = {
  profile: '/profile-edit',
  sport: '/profile',
  weekGoal: { pathname: '/training', params: { view: 'plan' } },
  trainingPlan: { pathname: '/training', params: { view: 'plan' } },
  firstWorkout: '/workout',
  trip: '/record',
  ai: '/ai',
  mealPlan: '/plan',
  foodLog: { pathname: '/plan', params: { view: 'log' } },
};

type Props = Omit<GuideSignals, 'hasWeekGoal' | 'hasWorkout' | 'hasTrip'>;

/** "Din vej i gang" på I dag: vælg et mål og få 3 skridt, der passer til dig. */
export function GuideCard(props: Props) {
  const t = tr.guide;
  const { loaded, goal, hidden } = useGuide();
  const history = useGuideHistory();
  if (!loaded || hidden) return null;

  const goals = goalsFor(props.ageYears);
  // Et mål, der ikke længere passer (fx "Tabe mig", hvis alderen er rettet til under 18), vælges forfra.
  const current = goal && goals.includes(goal) ? goal : null;

  if (!current) {
    return (
      <View style={styles.card}>
        <Header />
        <Text style={styles.text}>{t.ask}</Text>
        <View style={styles.chips}>
          {goals.map((g) => (
            <Pressable key={g} onPress={() => setGuideGoal(g)} accessibilityRole="button" style={styles.chip}>
              <Text style={styles.chipText}>{t.goals[g]}</Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={() => setGuideHidden(true)} accessibilityRole="button" hitSlop={8} style={styles.link}>
          <Text style={styles.linkText}>{t.hide}</Text>
        </Pressable>
      </View>
    );
  }

  const steps = guideSteps(current, { ...props, ...history });
  const doneCount = steps.filter((s) => s.done).length;
  const allDone = doneCount === steps.length;

  return (
    <View style={styles.card}>
      <Header title={t.goals[current]} />
      <Text style={styles.small}>{t.progress(doneCount, steps.length)}</Text>
      {allDone ? (
        <Text style={styles.text}>{t.done}</Text>
      ) : (
        steps.map(({ step, done }) => (
          <View key={step} style={styles.step}>
            <View style={[styles.dot, done && styles.dotDone]}>{done && <Icon name="check" size={14} color="#FFFFFF" />}</View>
            <Text
              style={[styles.stepText, done && styles.stepDone]}
              accessibilityLabel={done ? `${t.steps[step]}, ${t.stepDone}` : t.steps[step]}
            >
              {t.steps[step]}
            </Text>
            {!done && (
              <Pressable onPress={() => router.push(STEP_HREF[step])} accessibilityRole="button" style={styles.action}>
                <Text style={styles.actionText}>{t.actions[step]}</Text>
              </Pressable>
            )}
          </View>
        ))
      )}
      <View style={styles.footer}>
        <Pressable onPress={() => setGuideGoal(null)} accessibilityRole="button" hitSlop={8} style={styles.link}>
          <Text style={styles.linkText}>{t.changeGoal}</Text>
        </Pressable>
        <Pressable onPress={() => setGuideHidden(true)} accessibilityRole="button" hitSlop={8} style={styles.link}>
          <Text style={styles.linkText}>{t.hide}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Header({ title }: { title?: string }) {
  return (
    <View style={styles.head}>
      <Icon name="compass" size={18} color={colors.accentDark} />
      <Text style={styles.eyebrow}>{tr.guide.title}</Text>
      {title ? (
        <Text style={styles.title} accessibilityRole="header">
          {title}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 8 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4, color: colors.accentDark },
  title: { flexBasis: '100%', fontSize: 17, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  small: { fontSize: 13, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 999, backgroundColor: colors.lavender, justifyContent: 'center' },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  step: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: MIN_TOUCH, borderTopWidth: 1, borderTopColor: colors.border },
  dot: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  dotDone: { backgroundColor: colors.green, borderColor: colors.green },
  stepText: { flex: 1, fontSize: 15, color: colors.text },
  stepDone: { color: colors.textMuted, textDecorationLine: 'line-through' },
  action: { minHeight: 36, paddingHorizontal: 12, borderRadius: 12, backgroundColor: colors.accentTint, justifyContent: 'center' },
  actionText: { fontSize: 13, fontWeight: '700', color: colors.accentDark },
  footer: { flexDirection: 'row', gap: spacing.md, marginTop: 4 },
  link: { minHeight: 32, justifyContent: 'center' },
  linkText: { fontSize: 13, color: colors.accentDark, fontWeight: '600' },
});
