import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FoodLogView } from '@/components/FoodLogView';
import { MealCard } from '@/components/MealCard';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, pastels, radius, shadow, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { da } from '@/i18n/da';
import { ChatError, pickModel, sendChat } from '@/lib/ai/chat';
import { buildCoachSystemPrompt } from '@/lib/ai/coach-prompt';
import { getAiConnection } from '@/lib/ai/key-store';
import { buildMealPlanRequest } from '@/lib/ai/meal-plan-prompt';
import { PROVIDERS } from '@/lib/ai/providers';
import { calculateTdee } from '@/lib/energy';
import { formatNumber, roundKcal } from '@/lib/format';
import { MealPlanParseError, parseMealPlan, sumSelected } from '@/lib/meal-plan/parse';
import type { MealSlot } from '@/lib/meal-plan/types';
import { validateProfile } from '@/lib/profile-validation';

const t = da.plan;
const s = da.start;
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
      {option(da.foodLog.switchPlan, !log, 'plan')}
      {option(da.foodLog.switchLog, log, 'log')}
    </View>
  );
}

function MealPlanView({ header }: { header: ReactNode }) {
  const { values, activity, diet } = useProfile();
  const { level } = useDetailLevel();
  const { plan, selected, setPlan, select } = useMealPlan();

  const [filter, setFilter] = useState<MealSlot | 'all'>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PlanError | null>(null);
  const [removed, setRemoved] = useState(0);
  const [providerLabel, setProviderLabel] = useState<string | null>(null);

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
      setProviderLabel(PROVIDERS[connection.provider].label);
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
      setFilter('all');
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
  const diff = totals.kcal - plan.targetKcal;
  const onTrack = Math.abs(diff) <= plan.targetKcal * 0.07;
  const visible = plan.meals
    .map((meal, index) => ({ meal, index }))
    .filter(({ meal }) => filter === 'all' || meal.slot === filter);

  return (
    <Screen
      title={t.title}
      right={providerLabel ? <Pill label={da.coach.via(providerLabel)} strong /> : undefined}
    >
      {header}
      <View style={styles.totalCard} accessible accessibilityLabel={t.summaryA11y(totals.kcal, plan.targetKcal)}>
        <View style={styles.totalRow}>
          <Text style={styles.small}>{t.todayTotal}</Text>
          <Text style={styles.totalValue}>
            {formatNumber(totals.kcal)} <Text style={styles.small}>/ {formatNumber(plan.targetKcal)} kcal</Text>
          </Text>
        </View>
        <View style={styles.track}>
          <View
            style={[
              styles.fill,
              { width: `${Math.min(totals.kcal / plan.targetKcal, 1) * 100}%` },
              !onTrack && styles.fillOff,
            ]}
          />
        </View>
        <Text style={[styles.status, !onTrack && styles.statusOff]}>
          {onTrack ? t.onTrack : diff > 0 ? t.over(diff) : t.under(-diff)}
        </Text>
        {level !== 'simple' && (
          <Text style={styles.small}>{t.macros(totals.proteinG, totals.carbsG, totals.fatG)}</Text>
        )}
      </View>

      <View style={styles.filters} accessibilityRole="tablist">
        <FilterPill label={t.all} selected={filter === 'all'} onPress={() => setFilter('all')} />
        {plan.meals.map((meal) => (
          <FilterPill
            key={meal.slot}
            label={t.slots[meal.slot]}
            selected={filter === meal.slot}
            onPress={() => setFilter(meal.slot)}
          />
        ))}
      </View>

      {removed > 0 && <Text style={styles.hint}>{t.removed(removed)}</Text>}

      {visible.map(({ meal, index }) => (
        <MealCard
          key={meal.slot}
          meal={meal}
          color={pastels[index % pastels.length]}
          selectedIndex={selected[index] ?? 0}
          onSelect={(optionIndex) => select(index, optionIndex)}
          detailLevel={level}
        />
      ))}

      <Text style={styles.hint}>{t.estimateNote}</Text>

      <Link href={{ pathname: '/coach', params: { mode: 'plan' } }} asChild>
        <Button label={`💬 ${t.editWithCoach}`} />
      </Link>
      <Button label={t.newPlan} variant="outline" onPress={() => setPlan(null)} />
      <ErrorText error={error} />
    </Screen>
  );
}

function FilterPill({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      style={StyleSheet.flatten([styles.filter, selected && styles.filterSelected])}
    >
      <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{label}</Text>
    </Pressable>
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
          <Button label={da.ai.openButton} variant="dark" />
        </Link>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  filter: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: radius.sm, justifyContent: 'center' },
  filterSelected: { backgroundColor: colors.ink },
  filterText: { fontSize: 13, color: colors.textMuted },
  filterTextSelected: { color: '#FFFFFF', fontWeight: '600' },
  errorBox: { gap: spacing.sm },
  error: { fontSize: 15, color: colors.error },
});
