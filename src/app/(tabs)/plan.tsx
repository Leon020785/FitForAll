import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { FoodLogView } from '@/components/FoodLogView';
import { MealTimelineRow } from '@/components/MealTimelineRow';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, shadow, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { useMealEating } from '@/hooks/useMealEating';
import { tr } from '@/i18n';
import { ChatError, pickModel, sendChat } from '@/lib/ai/chat';
import { buildCoachSystemPrompt } from '@/lib/ai/coach-prompt';
import { getAiConnection } from '@/lib/ai/key-store';
import { buildMealPlanRequest } from '@/lib/ai/meal-plan-prompt';
import { calculateTdee } from '@/lib/energy';
import { formatNumber, roundKcal } from '@/lib/format';
import { MealPlanParseError, parseMealPlan, sumSelected } from '@/lib/meal-plan/parse';
import { validateProfile } from '@/lib/profile-validation';

const t = tr.plan;
const s = tr.start;
type PlanError = 'no-ai' | 'invalid-key' | 'no-credit' | 'rate-limit' | 'network' | 'bad-plan' | 'unknown';

/**
 * Kostplan-fanen med en vælger øverst:
 * "Min plan" (dagens plan som kort, US-11) | "Spist i dag" (madlog uden plan, US-14).
 */
export default function PlanScreen() {
  const { view } = useLocalSearchParams<{ view?: string }>();
  const showLog = view === 'log';
  const header = <ViewSwitch log={showLog} />;
  return showLog ? <FoodLogView header={header} /> : <MealPlanView header={header} />;
}

function ViewSwitch({ log }: { log: boolean }) {
  const option = (label: string, selected: boolean, value: 'plan' | 'log') => (
    <Pressable
      onPress={() => router.setParams({ view: value })}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      style={StyleSheet.flatten([styles.switchOption, selected && styles.switchSelected])}
    >
      <Text style={[styles.switchText, selected && styles.switchTextSelected]}>{label}</Text>
    </Pressable>
  );
  return (
    <View style={styles.switch} accessibilityRole="tablist">
      {option(tr.foodLog.switchPlan, !log, 'plan')}
      {option(tr.foodLog.switchLog, log, 'log')}
    </View>
  );
}

function MealPlanView({ header }: { header: ReactNode }) {
  const { values, activity, diet } = useProfile();
  const { level } = useDetailLevel();
  const { plan, selected, setPlan } = useMealPlan();
  const { isEaten, toggle } = useMealEating();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PlanError | null>(null);
  const [removed, setRemoved] = useState(0);

  const profile = validateProfile(values);

  const generate = async () => {
    if (!profile.ok) return;
    const targetKcal = roundKcal(calculateTdee(profile.body, activity));
    setLoading(true);
    setError(null);
    try {
      const connection = await getAiConnection();
      if (!connection) {
        setError('no-ai');
        return;
      }
      const model = await pickModel(connection.provider, connection.apiKey);
      const system = buildCoachSystemPrompt({ body: profile.body, activity, diet, detailLevel: level });
      const reply = await sendChat(
        connection.provider,
        connection.apiKey,
        model,
        system,
        [{ role: 'user', content: buildMealPlanRequest(targetKcal, diet, false) }],
        { json: true, maxTokens: 6000 },
      );
      const parsed = parseMealPlan(reply, targetKcal, diet);
      setRemoved(parsed.removedOptions);
      setPlan(parsed.plan);
    } catch (e) {
      if (e instanceof ChatError) setError(e.code);
      else if (e instanceof MealPlanParseError) setError('bad-plan');
      else setError('unknown');
    } finally {
      setLoading(false);
    }
  };

  // Ingen plan endnu: vis "Hvordan vil du i gang?"
  if (!plan) {
    return (
      <Screen subtitle={s.eyebrow} title={s.title}>
        {header}
        <Text style={styles.intro}>{s.intro}</Text>

        <Link href={{ pathname: '/coach', params: { mode: 'plan' } }} asChild>
          <Pressable accessibilityRole="button" style={styles.choiceMain}>
            <View style={styles.choiceTop}>
              <View style={styles.iconDark}>
                <Text style={styles.iconDarkText}>🎙</Text>
              </View>
              <Pill label={s.recommended} />
            </View>
            <Text style={styles.choiceTitle}>{s.chatTitle}</Text>
            <Text style={styles.choiceText}>{s.chatText}</Text>
            <View style={styles.pills}>
              <Pill label={s.chatTime} />
              <Pill label={s.chatAi} />
            </View>
          </Pressable>
        </Link>

        <Link href="/profile-edit" asChild>
          <Pressable accessibilityRole="button" style={styles.choiceForm}>
            <View style={styles.iconLight}>
              <Text style={styles.iconLightText}>✎</Text>
            </View>
            <Text style={styles.choiceTitle}>{s.formTitle}</Text>
            <Text style={styles.choiceText}>{s.formText}</Text>
            <View style={styles.pills}>
              <Pill label={s.formTime} />
              <Pill label={s.formNoAi} />
            </View>
          </Pressable>
        </Link>

        {profile.ok && (
          <Button label={t.makePlan} variant="dark" onPress={generate} loading={loading} />
        )}
        {loading && <Text style={styles.hint}>{t.generating}</Text>}
        <ErrorText error={error} />
      </Screen>
    );
  }

  const totals = sumSelected(plan, selected);
  const eatenCount = plan.meals.filter((_, i) => isEaten(i)).length;
  const nextIndex = plan.meals.findIndex((_, i) => !isEaten(i));
  const macroKcal = totals.proteinG * 4 + totals.carbsG * 4 + totals.fatG * 9 || 1;

  return (
    <Screen
      title={t.title}
      right={
        <Link href="/shopping" asChild>
          <Pressable accessibilityRole="button" accessibilityLabel={t.shopping} style={styles.headerButton}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M4 5h2l2 10h10l2-7H7" />
              <Circle cx={9} cy={19} r={1.5} />
              <Circle cx={17} cy={19} r={1.5} />
            </Svg>
          </Pressable>
        </Link>
      }
    >
      {header}
      <View style={styles.totalCard} accessible accessibilityLabel={t.summaryA11y(totals.kcal, plan.targetKcal)}>
        <View style={styles.totalRow}>
          <Text style={styles.small}>{t.mealsEaten(eatenCount, plan.meals.length)}</Text>
          <Text style={styles.totalValue}>
            {formatNumber(totals.kcal)} <Text style={styles.small}>/ {formatNumber(plan.targetKcal)} kcal</Text>
          </Text>
        </View>
        <View style={styles.macroBar}>
          <View style={[styles.macroSeg, { flex: (totals.proteinG * 4) / macroKcal, backgroundColor: colors.ringStart }]} />
          <View style={[styles.macroSeg, { flex: (totals.carbsG * 4) / macroKcal, backgroundColor: colors.ringEnd }]} />
          <View style={[styles.macroSeg, { flex: (totals.fatG * 9) / macroKcal, backgroundColor: colors.burn }]} />
        </View>
        {level !== 'simple' && (
          <View style={styles.legend}>
            <Legend color={colors.ringStart} label={t.legend.protein(totals.proteinG)} />
            <Legend color={colors.ringEnd} label={t.legend.carbs(totals.carbsG)} />
            <Legend color={colors.burn} label={t.legend.fat(totals.fatG)} />
          </View>
        )}
      </View>

      {removed > 0 && <Text style={styles.hint}>{t.removed(removed)}</Text>}

      {plan.meals.map((meal, index) => {
        const option = meal.options[selected[index] ?? 0] ?? meal.options[0];
        return (
          <MealTimelineRow
            key={meal.slot + index}
            index={index}
            meal={meal}
            option={option}
            eaten={isEaten(index)}
            isNext={index === nextIndex}
            showProtein={level !== 'simple'}
            onToggle={() => toggle(index)}
          />
        );
      })}

      <Text style={styles.hint}>{t.estimateNote}</Text>

      <Link href={{ pathname: '/coach', params: { mode: 'plan' } }} asChild>
        <Button label={`💬 ${t.editWithCoach}`} />
      </Link>
      <Button label={t.newPlan} variant="outline" onPress={() => setPlan(null)} />
      <ErrorText error={error} />
    </Screen>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <Text style={styles.small}>{label}</Text>
    </View>
  );
}


function ErrorText({ error }: { error: PlanError | null }) {
  if (!error) return null;
  return (
    <View style={styles.errorBox}>
      <Text style={styles.error} accessibilityLiveRegion="polite">
        {t.errors[error]}
      </Text>
      {error === 'no-ai' && (
        <Link href="/ai" asChild>
          <Button label={tr.ai.openButton} variant="dark" />
        </Link>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  headerButton: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  macroBar: { flexDirection: 'row', height: 12, borderRadius: 6, overflow: 'hidden', gap: 2 },
  macroSeg: { height: 12 },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 10, height: 10, borderRadius: 3 },
  switch: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.pill, padding: 4, ...shadow },
  switchOption: {
    flex: 1,
    minHeight: MIN_TOUCH,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchSelected: { backgroundColor: colors.ink },
  switchText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  switchTextSelected: { color: '#FFFFFF' },
  intro: { fontSize: 15, lineHeight: 23, color: colors.textMuted },
  choiceMain: {
    backgroundColor: colors.lavender,
    borderRadius: 28,
    padding: 20,
    gap: 10,
    borderWidth: 2,
    borderColor: colors.ink,
  },
  choiceForm: { backgroundColor: colors.mint, borderRadius: 28, padding: 20, gap: 10 },
  choiceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconDark: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconDarkText: { fontSize: 22, color: '#FFFFFF' },
  iconLight: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconLightText: { fontSize: 22 },
  choiceTitle: { fontSize: 20, fontWeight: '700' },
  choiceText: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hint: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  small: { fontSize: 13, color: colors.textMuted },
  totalCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, ...shadow },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  totalValue: { fontSize: 18, fontWeight: '700' },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.ringTrack, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.ringEnd },
  fillOff: { backgroundColor: '#F0A36B' },
  status: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  statusOff: { color: '#9A3412' },
  errorBox: { gap: spacing.sm },
  error: { fontSize: 15, color: colors.error },
});
