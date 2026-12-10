import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { todayKey } from '@/lib/food-log/food-log';
import type { MealSlot } from '@/lib/meal-plan/types';
import { loadClients } from '@/lib/share/clients';
import { loadLibrary, storeInLibrary, updateStoredPlan } from '@/lib/share/library';
import {
  buildMealPlan,
  buildTrainingPlan,
  dayDrafts,
  dayDraftText,
  MAX_DAYS,
  MAX_MEALS,
  mealDrafts,
  mealDraftText,
  type DayDraft,
  type MealDraft,
} from '@/lib/share/plan-writer';

/** Navne, træneren kan vælge med ét tryk. "Måltid N" har ingen fast plads. */
const NAMED_SLOTS: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner', 'preWorkout', 'postWorkout'];

const emptyMeal = (n: number): MealDraft => ({ title: tr.planWriter.mealNumber(n), time: '', text: '', kcal: '', protein: '' });
const emptyDay = (n: number): DayDraft => ({ name: tr.planWriter.dayNumber(n), focus: '', text: '' });

/**
 * Træneren skriver selv en kost- eller træningsplan – frit, med egne navne på måltider og dage.
 * Kan gemmes som den er, eller sendes til AI'en, som gør den færdig.
 * Params: kind (meal | training), id (ret en gemt plan), client (klient-id).
 */
export default function PlanWriterScreen() {
  const t = tr.planWriter;
  const params = useLocalSearchParams<{ kind?: string; id?: string; client?: string }>();
  const kind: 'meal' | 'training' = params.kind === 'training' ? 'training' : 'meal';
  const [name, setName] = useState('');
  const [dayKcal, setDayKcal] = useState('');
  const [meals, setMeals] = useState<MealDraft[]>([emptyMeal(1), emptyMeal(2), emptyMeal(3)]);
  const [days, setDays] = useState<DayDraft[]>([emptyDay(1)]);
  const [clientName, setClientName] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);

  // Ret en gemt plan: fyld felterne ud fra den.
  useEffect(() => {
    if (!params.id) return;
    loadLibrary().then((lib) => {
      if (kind === 'meal') {
        const s = lib.meal.find((x) => x.id === params.id);
        if (!s) return;
        const d = mealDrafts(s.plan, (slot) => tr.plan.slots[slot]);
        setName(s.name);
        setDayKcal(d.dayKcal);
        setMeals(d.meals);
      } else {
        const s = lib.training.find((x) => x.id === params.id);
        if (!s) return;
        setName(s.name);
        setDays(dayDrafts(s.plan));
      }
    });
  }, [params.id, kind]);
  useEffect(() => {
    if (!params.client) return;
    loadClients().then((list) => setClientName(list.find((c) => c.clientId === params.client)?.name));
  }, [params.client]);

  const setMeal = (i: number, patch: Partial<MealDraft>) => setMeals(meals.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const setDay = (i: number, patch: Partial<DayDraft>) => setDays(days.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const clientParam = params.client ? { client: params.client } : {};

  const save = async () => {
    setError(null);
    const today = todayKey();
    if (kind === 'meal') {
      const r = buildMealPlan(dayKcal, meals);
      if ('error' in r) return setError(r.error === 'needFood' ? t.needFood : t.needKcal);
      const planName = name.trim() || t.defaultMealName(r.plan.targetKcal);
      const id = params.id ?? (await storeInLibrary('meal', r.plan, planName, today, clientName));
      if (params.id) await updateStoredPlan('meal', params.id, r.plan, planName, today);
      router.replace({ pathname: '/share-plan', params: { ...clientParam, meal: id } });
    } else {
      const plan = buildTrainingPlan(name.trim() || tr.share.libTraining, days);
      if (!plan) return setError(t.needExercise);
      const id = params.id ?? (await storeInLibrary('training', plan, plan.name, today, clientName));
      if (params.id) await updateStoredPlan('training', params.id, plan, plan.name, today);
      router.replace({ pathname: '/share-plan', params: { ...clientParam, training: id } });
    }
  };

  const askAi = () => {
    const text = kind === 'meal' ? mealDraftText(dayKcal, meals) : dayDraftText(name, days);
    if (!text.trim()) return setError(t.needSomething);
    router.push({
      pathname: '/coach',
      params: {
        mode: kind === 'meal' ? 'trainermeal' : 'trainerplan',
        q: kind === 'meal' ? t.aiMealPrompt(text) : t.aiTrainingPrompt(text),
        send: '1',
        ...clientParam,
      },
    });
  };

  const title = params.id ? (kind === 'meal' ? t.editMealTitle : t.editTrainingTitle) : kind === 'meal' ? t.mealTitle : t.trainingTitle;

  return (
    <Screen title={title} back backFallback={{ pathname: '/share-plan', params: clientParam }} withTabBar={false}>
      <Text style={styles.small}>{kind === 'meal' ? t.mealIntro : t.trainingIntro}</Text>

      <Field label={t.planName} value={name} onChange={setName} placeholder={t.planNamePlaceholder} maxLength={60} />

      {kind === 'meal' ? (
        <>
          <Field label={t.dayKcal} value={dayKcal} onChange={setDayKcal} placeholder="2000" numeric hint={t.dayKcalHint} />
          {meals.map((m, i) => (
            <View key={i} style={styles.card}>
              <View style={styles.cardHead}>
                <TextInput
                  value={m.title}
                  onChangeText={(title) => setMeal(i, { title, slot: undefined })}
                  maxLength={30}
                  accessibilityLabel={t.mealName}
                  style={styles.cardTitle}
                />
                {meals.length > 1 && (
                  <RemoveButton label={t.removeMeal(m.title)} onPress={() => setMeals(meals.filter((_, j) => j !== i))} />
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                <Chip label={t.mealNumber(i + 1)} on={!m.slot && m.title === t.mealNumber(i + 1)} onPress={() => setMeal(i, { title: t.mealNumber(i + 1), slot: undefined })} />
                {NAMED_SLOTS.map((slot) => (
                  <Chip key={slot} label={tr.plan.slots[slot]} on={m.slot === slot} onPress={() => setMeal(i, { title: tr.plan.slots[slot], slot })} />
                ))}
              </ScrollView>
              <Field label={t.food} value={m.text} onChange={(text) => setMeal(i, { text })} placeholder={t.foodPlaceholder} multiline />
              <View style={styles.row}>
                <Field label={t.time} value={m.time} onChange={(time) => setMeal(i, { time })} placeholder="07:30" small />
                <Field label={t.kcal} value={m.kcal} onChange={(kcal) => setMeal(i, { kcal })} placeholder={t.optional} numeric small />
                <Field label={t.protein} value={m.protein} onChange={(protein) => setMeal(i, { protein })} placeholder={t.optional} numeric small />
              </View>
            </View>
          ))}
          {meals.length < MAX_MEALS && <Button label={t.addMeal} variant="outline" onPress={() => setMeals([...meals, emptyMeal(meals.length + 1)])} />}
        </>
      ) : (
        <>
          {days.map((d, i) => (
            <View key={i} style={styles.card}>
              <View style={styles.cardHead}>
                <TextInput value={d.name} onChangeText={(n) => setDay(i, { name: n })} maxLength={40} accessibilityLabel={t.dayName} style={styles.cardTitle} />
                {days.length > 1 && <RemoveButton label={t.removeDay(d.name)} onPress={() => setDays(days.filter((_, j) => j !== i))} />}
              </View>
              <Field label={t.focus} value={d.focus} onChange={(focus) => setDay(i, { focus })} placeholder={t.focusPlaceholder} maxLength={60} />
              <Field label={t.exercises} value={d.text} onChange={(text) => setDay(i, { text })} placeholder={t.exercisesPlaceholder} multiline />
            </View>
          ))}
          {days.length < MAX_DAYS && <Button label={t.addDay} variant="outline" onPress={() => setDays([...days, emptyDay(days.length + 1)])} />}
        </>
      )}

      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
      <Button label={t.save} icon="check" onPress={save} />
      <Button label={t.aiFinish} icon="sparkles" variant="outline" onPress={askAi} />
      <Text style={styles.small}>{t.aiFinishHint}</Text>
    </Screen>
  );
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  multiline,
  numeric,
  small,
  maxLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  multiline?: boolean;
  numeric?: boolean;
  small?: boolean;
  maxLength?: number;
}) {
  return (
    <View style={small ? styles.fieldSmall : styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        multiline={multiline}
        keyboardType={numeric ? 'number-pad' : 'default'}
        maxLength={maxLength ?? (multiline ? 800 : 10)}
        accessibilityLabel={label}
        style={StyleSheet.flatten([styles.input, multiline && styles.multiline])}
      />
      {hint ? <Text style={styles.small}>{hint}</Text> : null}
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={StyleSheet.flatten([styles.chip, on && styles.chipOn])}
    >
      <Text style={StyleSheet.flatten([styles.chipText, on && styles.chipTextOn])}>{label}</Text>
    </Pressable>
  );
}

function RemoveButton({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.remove}>
      <Icon name="trash" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  error: { fontSize: 14, fontWeight: '600', color: colors.error },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { flex: 1, minHeight: MIN_TOUCH, fontSize: 17, fontWeight: '700', color: colors.text, borderBottomWidth: 1.5, borderBottomColor: colors.border },
  remove: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  chips: { gap: spacing.xs, paddingVertical: 2 },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 12, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border },
  chipOn: { borderColor: colors.accent, backgroundColor: colors.accent },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  chipTextOn: { color: '#FFFFFF' },
  row: { flexDirection: 'row', gap: spacing.sm },
  field: { gap: 4 },
  fieldSmall: { flex: 1, gap: 4 },
  label: { fontSize: 13, fontWeight: '600', color: colors.text },
  input: {
    minHeight: MIN_TOUCH,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.background,
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
