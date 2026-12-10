import { Image } from 'expo-image';
import { AiProgress } from '@/components/AiProgress';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { FoodLogView } from '@/components/FoodLogView';
import { MacroRing } from '@/components/ui/MacroRing';
import { AiAvatar } from '@/components/AiAvatar';
import { useStepBurn } from '@/hooks/useSteps';
import { MealLinkPrompt } from '@/components/MealLinkPrompt';
import { MealTimelineRow } from '@/components/MealTimelineRow';
import { foodPhoto } from '@/constants/photos';
import { TipCard } from '@/components/TipCard';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, shadow, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useFoodLog } from '@/context/FoodLogContext';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { useMealEating } from '@/hooks/useMealEating';
import { tr } from '@/i18n';
import { ChatError, pickModel, streamChat } from '@/lib/ai/chat';
import { mealSlotsSoFar } from '@/lib/ai/stream-preview';
import { buildCoachSystemPrompt } from '@/lib/ai/coach-prompt';
import { getAiConnection } from '@/lib/ai/key-store';
import { useMealName } from '@/hooks/useMealName';
import { EatingTimesPicker } from '@/components/EatingTimesPicker';
import { buildMealPlanRequest } from '@/lib/ai/meal-plan-prompt';
import { isMinor } from '@/lib/age';
import { energyTarget } from '@/lib/energy';
import { formatNumber, roundKcal } from '@/lib/format';
import { MealPlanParseError, parseMealPlan, sumSelected } from '@/lib/meal-plan/parse';
import { validateProfile } from '@/lib/profile-validation';
import { foodTips } from '@/lib/tips';
import { sumBurned } from '@/lib/training/training';
import { sumEntries } from '@/lib/food-log/food-log';
import { Icon } from '@/components/ui/Icon';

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
  const { entries: trainingToday, plan: trainingPlan } = useTraining();
  const { values, activity, diet, sports, eatingTimes } = useProfile();
  const { level } = useDetailLevel();
  const { plan, selected, select, setPlan } = useMealPlan();
  // Første gang: spørg om spisetider, før planen laves. Kortet bliver stående, så tiderne kan justeres.
  const [askTimes, setAskTimes] = useState(eatingTimes === undefined);
  const mealName = useMealName();
  const stepBurn = useStepBurn();
  const { isEaten, toggle, status, ateInstead } = useMealEating();
  const { entries: foodToday } = useFoodLog();

  const [loading, setLoading] = useState(false);
  /** Streaming: hvilke måltider AI'en er nået til. */
  const [progress, setProgress] = useState('');
  const [error, setError] = useState<PlanError | null>(null);
  const [removed, setRemoved] = useState(0);

  const profile = validateProfile(values);

  const generate = async () => {
    if (!profile.ok) return;
    const base = energyTarget(profile.body, activity);
    if (base === null) return; // Under 18: ingen kostplan med kalorier.
    const targetKcal = roundKcal(base);
    setLoading(true);
    setError(null);
    try {
      const connection = await getAiConnection();
      if (!connection) {
        setError('no-ai');
        return;
      }
      const model = await pickModel(connection.provider, connection.apiKey);
      const system = buildCoachSystemPrompt({ body: profile.body, activity, diet, detailLevel: level, sports, eatingTimes });
      const reply = await streamChat(
        connection.provider,
        connection.apiKey,
        model,
        system,
        [{ role: 'user', content: buildMealPlanRequest(targetKcal, diet, false, eatingTimes) }],
        { json: true, maxTokens: 6000 },
        (soFar) => {
          const slots = mealSlotsSoFar(soFar);
          if (slots.length > 0) setProgress(tr.coach.streamMeals(slots.map((x) => t.slots[x]).join(', ')));
        },
      );
      const parsed = parseMealPlan(reply, targetKcal, diet);
      setRemoved(parsed.removedOptions);
      setPlan(parsed.plan);
    } catch (e) {
      if (e instanceof ChatError) setError(e.code);
      else if (e instanceof MealPlanParseError) setError('bad-plan');
      else setError('unknown');
    } finally {
      setProgress('');
      setLoading(false);
    }
  };

  // Ingen plan endnu: vis "Hvordan vil du i gang?"
  if (!plan) {
    return (
      <Screen subtitle={s.eyebrow} title={s.title}>
        {header}
        <Image source={foodPhoto(0).source} contentPosition={foodPhoto(0).position} contentFit="cover" style={styles.heroPhoto} />
        <Text style={styles.intro}>{s.intro}</Text>

        {askTimes && (
          <View style={styles.askTimes}>
            <Text style={styles.askTitle} accessibilityRole="header">
              {tr.eatingTimes.askTitle}
            </Text>
            <Text style={styles.intro}>{tr.eatingTimes.askHint}</Text>
            <EatingTimesPicker embedded />
            {eatingTimes === undefined && (
              <Button label={tr.eatingTimes.skip} variant="light" onPress={() => setAskTimes(false)} />
            )}
          </View>
        )}

        <Link href={{ pathname: '/coach', params: { mode: 'plan' } }} asChild>
          <Pressable accessibilityRole="button" style={styles.choiceMain}>
            <View style={styles.choiceTop}>
              <AiAvatar size={48} />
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
              <Icon name="edit" size={22} />
            </View>
            <Text style={styles.choiceTitle}>{s.formTitle}</Text>
            <Text style={styles.choiceText}>{s.formText}</Text>
            <View style={styles.pills}>
              <Pill label={s.formTime} />
              <Pill label={s.formNoAi} />
            </View>
          </Pressable>
        </Link>

        {!(profile.ok && isMinor(profile.body.ageYears)) && (
          <Link href="/ready-plans" asChild>
            <Pressable accessibilityRole="button" style={styles.choiceReady}>
              <View style={styles.iconLight}>
                <Icon name="recipe" size={22} />
              </View>
              <Text style={styles.choiceTitle}>{tr.readyPlans.cardTitle}</Text>
              <Text style={styles.choiceText}>{tr.readyPlans.cardText}</Text>
              <View style={styles.pills}>
                <Pill label={tr.readyPlans.cardCount} />
                <Pill label={s.formNoAi} />
              </View>
            </Pressable>
          </Link>
        )}

        {profile.ok && !isMinor(profile.body.ageYears) && (
          <Button label={t.makePlan} variant="dark" onPress={generate} loading={loading} />
        )}
        {profile.ok && isMinor(profile.body.ageYears) && <Text style={styles.hint}>{tr.youth.noTarget}</Text>}
        {loading && <AiProgress task="plan" label={progress || undefined} />}
        <ErrorText error={error} />
      </Screen>
    );
  }

  const totals = sumSelected(plan, selected);
  // Det, brugeren faktisk har spist i dag (også det, der ikke stod i planen).
  const eatenKcal = sumEntries(foodToday).kcal;
  const hasOther = plan.meals.some((_, i) => status(i) === 'other');
  const insteadFor = (i: number) => {
    const list = ateInstead(i);
    return list.length > 0 ? { names: list.map((e) => e.name).join(', '), kcal: sumEntries(list).kcal } : undefined;
  };
  const burnedToday = sumBurned(trainingToday).kcal + stepBurn.extraKcal;
  const eatenCount = plan.meals.filter((_, i) => isEaten(i)).length;
  const nextIndex = plan.meals.findIndex((_, i) => !isEaten(i));
  const nextMeal = nextIndex >= 0 ? plan.meals[nextIndex] : null;
  const nextOption = nextMeal ? (nextMeal.options[selected[nextIndex] ?? 0] ?? nextMeal.options[0]) : null;
  // Skifter til næste ret i måltidet (rundt i ring).
  const swap = (index: number) => {
    const count = plan.meals[index]?.options.length ?? 0;
    if (count > 1) select(index, ((selected[index] ?? 0) + 1) % count);
  };

  return (
    <Screen title={t.title}>
      {header}
      <View style={styles.ringCard}>
        <MacroRing
          size={190}
          eaten={sumEntries(foodToday)}
          target={plan.targetKcal}
          label={tr.ringView.today}
          value={formatNumber(eatenKcal)}
          caption={
            eatenKcal > plan.targetKcal
              ? tr.ringView.over(formatNumber(eatenKcal - plan.targetKcal))
              : tr.ringView.of(formatNumber(plan.targetKcal))
          }
          warn={eatenKcal > plan.targetKcal}
          accessibilityLabel={tr.ringView.a11y(eatenKcal, plan.targetKcal)}
        />
        <Text style={styles.summary} accessibilityLabel={t.summaryA11y(totals.kcal, plan.targetKcal)}>
          {t.mealsEaten(eatenCount, plan.meals.length)}
        </Text>
      </View>

      <MealLinkPrompt />

      {hasOther && eatenCount < plan.meals.length && (
        <View style={styles.adjustCard}>
          <Text style={styles.adjustText}>{tr.mealLink.adjustText}</Text>
          <Link href={{ pathname: '/coach', params: { mode: 'plan', adjust: '1', q: tr.adjustDay.ask } }} asChild>
            <Button label={tr.adjustDay.button} icon="sparkles" />
          </Link>
        </View>
      )}

      {burnedToday > 0 && <Text style={styles.burnHint}>{tr.burn.foodHint(formatNumber(burnedToday))}</Text>}
      {removed > 0 && <Text style={styles.hint}>{t.removed(removed)}</Text>}

      {nextMeal && nextOption ? (
        <View style={styles.nextCard}>
          <Image
            source={foodPhoto(nextIndex).source}
            contentPosition={foodPhoto(nextIndex).position}
            contentFit="cover"
            style={styles.foodPhoto}
            accessibilityIgnoresInvertColors
          />
          <Text style={styles.nextEyebrow}>
            {(nextMeal.time ? t.nextMealAt(nextMeal.time) : t.nextMeal).toUpperCase()}
          </Text>
          <View>
            <Text style={styles.nextName}>{nextOption.name}</Text>
            <Text style={styles.small}>
              {mealName(nextMeal.slot, nextIndex, nextMeal.title)} · {formatNumber(nextOption.kcal)} kcal
              {level !== 'simple' ? ` · protein ${nextOption.proteinG} g` : ''}
            </Text>
          </View>
          {nextMeal.options.length > 1 && (
            <Pressable onPress={() => swap(nextIndex)} accessibilityRole="button" accessibilityLabel={t.swapA11y(nextOption.name)} style={styles.swap}>
              <Text style={styles.swapText}>{t.swapButton((selected[nextIndex] ?? 0) + 1, nextMeal.options.length)}</Text>
            </Pressable>
          )}
          <View style={styles.row}>
            <Button label={t.iAteIt} icon="check" style={styles.grow} onPress={() => toggle(nextIndex)} />
            <Link href={{ pathname: '/meal', params: { index: String(nextIndex) } }} asChild>
              <Button label={t.seeRecipe} variant="outline" style={styles.flex} />
            </Link>
          </View>
        </View>
      ) : (
        <View style={styles.doneCard}>
          <Text style={styles.doneText}>{t.allEaten}</Text>
        </View>
      )}

      <Text style={styles.eyebrow} accessibilityRole="header">
        {t.restOfDay.toUpperCase()}
      </Text>
      {plan.meals.map((meal, index) => {
        if (index === nextIndex) return null;
        const option = meal.options[selected[index] ?? 0] ?? meal.options[0];
        return (
          <MealTimelineRow
            key={meal.slot + index}
            index={index}
            meal={meal}
            option={option}
            eaten={isEaten(index)}
            isNext={false}
            showProtein={level !== 'simple'}
            onToggle={() => toggle(index)}
            onSwap={() => swap(index)}
            instead={insteadFor(index)}
          />
        );
      })}

      <View style={styles.row}>
        <Link href="/shopping" asChild>
          <Button label={t.shopping} icon="cart" variant="outline" style={styles.flex} />
        </Link>
        <Link href={{ pathname: '/coach', params: { mode: 'plan' } }} asChild>
          <Button label={t.editShort} icon="chat" variant="outline" style={styles.flex} />
        </Link>
      </View>

      <TipCard ids={foodTips(trainingPlan?.goal ?? null)} />

      <Text style={styles.hint}>{plan.readyPlan ? tr.readyPlans.note : t.estimateNote}</Text>
      <Button label={t.newPlan} variant="light" onPress={() => setPlan(null)} />
      <ErrorText error={error} />
    </Screen>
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
  askTimes: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  askTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  burnHint: { fontSize: 14, lineHeight: 20, color: colors.text, backgroundColor: colors.peach, borderRadius: radius.sm, padding: 12 },
  switch: { flexDirection: 'row', gap: 6, backgroundColor: colors.segment, borderRadius: 18, padding: 5 },
  switchOption: {
    flex: 1,
    minHeight: MIN_TOUCH + 2,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchSelected: { backgroundColor: colors.card, ...shadow },
  switchText: { fontSize: 15, fontWeight: '600', color: colors.textMuted },
  switchTextSelected: { color: colors.text },
  summary: { fontSize: 14, color: colors.textMuted },
  ringCard: { alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md },
  row: { flexDirection: 'row', gap: spacing.sm },
  flex: { flex: 1 },
  grow: { flex: 1.3 },
  nextCard: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: 12, borderWidth: 2, borderColor: colors.accent, ...shadow },
  nextEyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, color: colors.accent },
  swap: { alignSelf: 'flex-start', minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.lavender, justifyContent: 'center' },
  swapText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  nextName: { fontSize: 19, fontWeight: '700', lineHeight: 25 },
  doneCard: { backgroundColor: colors.mint, borderRadius: radius.lg, padding: spacing.md },
  doneText: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  eyebrow: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, color: colors.textMuted, marginTop: 4 },
  foodPhoto: { height: 130, borderRadius: radius.md, marginBottom: 2 },
  heroPhoto: { height: 170, borderRadius: radius.lg },
  intro: { fontSize: 15, lineHeight: 23, color: colors.textMuted },
  choiceMain: {
    backgroundColor: colors.lavender,
    borderRadius: 28,
    padding: 20,
    gap: 10,
    borderWidth: 2,
    borderColor: colors.accent,
  },
  choiceForm: { backgroundColor: colors.mint, borderRadius: 28, padding: 20, gap: 10 },
  choiceReady: { backgroundColor: colors.peach, borderRadius: 28, padding: 20, gap: 10 },
  choiceTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconDark: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.accent,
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
  choiceTitle: { fontSize: 20, fontWeight: '700' },
  choiceText: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  hint: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  small: { fontSize: 13, color: colors.textMuted },
  errorBox: { gap: spacing.sm },
  error: { fontSize: 15, color: colors.error },
  adjustCard: { backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  adjustText: { fontSize: 15, lineHeight: 21, color: colors.text },
});
