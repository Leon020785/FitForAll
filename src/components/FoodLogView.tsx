import { Link } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { isMinor } from '@/lib/age';
import { useStepBurn } from '@/hooks/useSteps';
import { CalorieRing } from '@/components/ui/CalorieRing';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, fonts, MIN_TOUCH, radius, shadow, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useFoodLog } from '@/context/FoodLogContext';
import { useMealName } from '@/hooks/useMealName';
import { useProfile } from '@/context/ProfileContext';
import { dayOffsetHours, isShiftedDay } from '@/lib/eating-times';
import { useMealPlan } from '@/context/MealPlanContext';
import { useTraining } from '@/context/TrainingContext';
import { useMealEating } from '@/hooks/useMealEating';
import { tr } from '@/i18n';
import { energyTarget } from '@/lib/energy';
import { DAY_PARTS, entryPart, groupByDayPart, sumEntries, validateManualEntry, type ManualInput } from '@/lib/food-log/food-log';
import { formatNumber, roundKcal } from '@/lib/format';
import { validateProfile } from '@/lib/profile-validation';
import { sumBurned } from '@/lib/training/training';
import { MealLinkPrompt } from '@/components/MealLinkPrompt';
import { Icon } from '@/components/ui/Icon';

const t = tr.foodLog;
const EMPTY_FORM: ManualInput = { name: '', kcal: '', protein: '', carbs: '', fat: '' };

/**
 * "Spist i dag" (US-14): for dem, der ikke vil have en kostplan, men bare spiser normalt.
 * Viser dagens total i forhold til dagsbehovet – fx for dem, der tror, de spiser nok.
 */
export function FoodLogView({ header }: { header: ReactNode }) {
  const { entries, addItems, removeEntry, moveEntry } = useFoodLog();
  const [moving, setMoving] = useState<string | null>(null);
  const { values, activity, eatingTimes } = useProfile();
  const { level } = useDetailLevel();

  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<ManualInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<keyof typeof t.form.errors | null>(null);

  const profile = validateProfile(values);
  const { entries: workouts } = useTraining();
  const stepBurn = useStepBurn();
  const burned = sumBurned(workouts).kcal + stepBurn.extraKcal;
  const base = profile.ok ? energyTarget(profile.body, activity) : null;
  const baseTarget = base === null ? null : roundKcal(base);
  // Under 18: intet kaloriemål – kun hvad man har spist (se lib/age.ts).
  const minor = profile.ok && isMinor(profile.body.ageYears);
  // Valgmulighed A: dagsbehov (hverdag) + dagens loggede træning.
  const target = baseTarget === null ? null : baseTarget + roundKcal(burned);
  const total = sumEntries(entries);
  const diff = target === null ? 0 : total.kcal - target;
  // Inden for ±5 % tæller som "nået".
  const reached = target !== null && Math.abs(diff) <= target * 0.05;

  // Forslag: det første måltid i kostplanen, der ikke er krydset af endnu.
  const { plan, selected } = useMealPlan();
  const mealName = useMealName();
  const offset = dayOffsetHours(eatingTimes);
  // Forskudt dag: "Start på dagen" i stedet for "Morgen" osv.
  const partNames = isShiftedDay(eatingTimes) ? tr.eatingTimes.relativeParts : t.parts;
  const { isEaten, toggle } = useMealEating();
  const nextIndex = plan ? plan.meals.findIndex((_, i) => !isEaten(i)) : -1;
  const suggestion =
    plan && nextIndex >= 0
      ? (() => {
          const meal = plan.meals[nextIndex];
          const option = meal.options[selected[nextIndex] ?? 0] ?? meal.options[0];
          return { index: nextIndex, text: t.suggestion(mealName(meal.slot, nextIndex), option.name, formatNumber(option.kcal)) };
        })()
      : null;

  const submit = () => {
    const result = validateManualEntry(form);
    if (!result.ok) {
      setFormError(result.error);
      return;
    }
    addItems([result.item], 'manual');
    setForm(EMPTY_FORM);
    setFormError(null);
    setAdding(false);
  };

  const field = (key: keyof ManualInput, label: string, numeric = true) => (
    <TextInput
      value={form[key]}
      onChangeText={(text) => setForm((f) => ({ ...f, [key]: text }))}
      placeholder={label}
      placeholderTextColor={colors.textMuted}
      accessibilityLabel={label}
      keyboardType={numeric ? 'decimal-pad' : 'default'}
      style={[styles.input, numeric && styles.inputSmall]}
    />
  );

  return (
    <Screen title={t.title}>
      {header}
      <MealLinkPrompt />

      <View
        style={styles.totalCard}
        accessible
        accessibilityLabel={target ? t.a11yOf(total.kcal, target) : `${total.kcal} kcal`}
      >
        <View style={styles.ringRow}>
          <CalorieRing
            size={120}
            progress={target ? total.kcal / target : 0}
            value={target ? `${Math.round((total.kcal / target) * 100)}%` : formatNumber(total.kcal)}
            caption={target ? `${formatNumber(total.kcal)} kcal` : 'kcal'}
            accessibilityLabel={target ? t.a11yOf(total.kcal, target) : `${total.kcal} kcal`}
          />
          <View style={styles.ringText}>
            <Text style={styles.small}>{t.eaten}</Text>
            <Text style={styles.totalValue}>
              {formatNumber(total.kcal)} <Text style={styles.small}>{target ? t.of(formatNumber(target)) : 'kcal'}</Text>
            </Text>
            {target !== null && (
              <Text style={[styles.status, !reached && diff > 0 && styles.statusOver]}>
                {reached ? t.reached : diff < 0 ? t.missing(formatNumber(-diff)) : t.over(formatNumber(diff))}
              </Text>
            )}
          </View>
        </View>
        {target !== null && burned > 0 && baseTarget !== null && (
          <Text style={styles.small}>{t.targetBreakdown(formatNumber(baseTarget), formatNumber(roundKcal(burned)))}</Text>
        )}
        {level !== 'simple' && (
          <Text style={styles.small}>
            {level === 'detailed' ? t.macros(total.proteinG, total.carbsG, total.fatG) : t.protein(total.proteinG)}
          </Text>
        )}
        {minor && <Text style={styles.small}>{tr.youth.noTarget}</Text>}
        {target === null && !minor && (
          <>
            <Text style={styles.small}>{t.noProfile}</Text>
            <Link href="/profile-edit" asChild>
              <Button label={t.goToProfile} variant="outline" />
            </Link>
          </>
        )}
      </View>

      <View style={styles.actions}>
        <Link href={{ pathname: '/coach', params: { mode: 'log' } }} asChild>
          <Pressable accessibilityRole="button" accessibilityLabel={t.tellCoach} style={StyleSheet.flatten([styles.action, styles.actionDark])}>
            <Icon name="chat" size={22} color="#FFFFFF" />
            <Text style={[styles.actionText, styles.actionTextDark]}>{t.actions.coach}</Text>
          </Pressable>
        </Link>
        <Link href={{ pathname: '/coach', params: { mode: 'log', photo: 'camera' } }} asChild>
          <Pressable accessibilityRole="button" accessibilityLabel={t.photoCoach} style={styles.action}>
            <Icon name="camera" size={22} />
            <Text style={styles.actionText}>{t.actions.photo}</Text>
          </Pressable>
        </Link>
        <Pressable
          onPress={() => setAdding((a) => !a)}
          accessibilityRole="button"
          accessibilityState={{ expanded: adding }}
          accessibilityLabel={t.addSelf}
          style={[styles.action, adding && styles.actionOn]}
        >
          <Text style={styles.actionIcon}>＋</Text>
          <Text style={styles.actionText}>{t.actions.self}</Text>
        </Pressable>
      </View>

      {adding && (
        <View style={styles.formCard}>
          {field('name', t.form.name, false)}
          <View style={styles.formRow}>
            {field('kcal', t.form.kcal)}
            {level !== 'simple' && field('protein', t.form.protein)}
          </View>
          {level === 'detailed' && (
            <View style={styles.formRow}>
              {field('carbs', t.form.carbs)}
              {field('fat', t.form.fat)}
            </View>
          )}
          {formError && (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {t.form.errors[formError]}
            </Text>
          )}
          <View style={styles.formRow}>
            <Button label={t.form.add} style={styles.flex} onPress={submit} />
            <Button
              label={t.closeAdd}
              variant="outline"
              style={styles.flex}
              onPress={() => {
                setAdding(false);
                setFormError(null);
              }}
            />
          </View>
        </View>
      )}

      {suggestion && (
        <View style={styles.suggestion}>
          <Text style={styles.suggestionText}>{suggestion.text}</Text>
          <Button label={tr.meal.markEaten} variant="dark" onPress={() => toggle(suggestion.index)} />
        </View>
      )}

      {entries.length === 0 ? (
        <Text style={styles.empty}>{t.empty}</Text>
      ) : (
        groupByDayPart(entries, offset).map(({ part, entries: rows }) => (
          <View key={part} style={styles.list}>
            <Text style={styles.part}>{partNames[part]}</Text>
            {rows.map((e) => (
              <View key={e.id}>
                <View style={styles.entry}>
                <View style={styles.flex}>
                  <Text style={styles.entryName}>{e.name}</Text>
                  <Text style={styles.small}>
                    {e.time}
                    {e.amount ? ` · ${e.amount}` : ''}
                  </Text>
                  {level === 'detailed' && <Text style={styles.small}>{t.macros(e.proteinG, e.carbsG, e.fatG)}</Text>}
                  {level === 'medium' && <Text style={styles.small}>{t.protein(e.proteinG)}</Text>}
                </View>
                <View style={styles.entryRight}>
                  <Text style={styles.entryKcal}>{formatNumber(e.kcal)} kcal</Text>
                  <Pill label={e.source === 'ai' ? t.estimated : e.source === 'plan' ? t.fromPlan : t.manualTag} />
                </View>
                <Pressable
                  onPress={() => removeEntry(e.id)}
                  accessibilityRole="button"
                  accessibilityLabel={t.remove(e.name)}
                  style={styles.remove}
                >
                  <Icon name="close" size={18} color={colors.textMuted} />
                </Pressable>
                </View>
                <Pressable
                  onPress={() => setMoving(moving === e.id ? null : e.id)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: moving === e.id }}
                  style={styles.moveBtn}
                >
                  <View style={styles.moveInner}>
                    <Icon name="move" size={14} />
                    <Text style={styles.moveText}>{t.move}</Text>
                  </View>
                </Pressable>
                {moving === e.id && (
                  <View style={styles.moveRow} accessibilityLabel={t.moveTo(e.name)}>
                    {DAY_PARTS.filter((p) => p !== entryPart(e, offset)).map((p) => (
                      <Pressable
                        key={p}
                        onPress={() => {
                          moveEntry(e.id, p);
                          setMoving(null);
                        }}
                        accessibilityRole="button"
                        style={styles.moveChip}
                      >
                        <Text style={styles.moveChipText}>{partNames[p]}</Text>
                      </Pressable>
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>
        ))
      )}

      <Text style={styles.note}>{t.note}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  moveBtn: { alignSelf: 'flex-start', minHeight: 36, justifyContent: 'center', paddingHorizontal: 4 },
  moveText: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  moveRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs, paddingBottom: spacing.sm },
  moveChip: { minHeight: 40, paddingHorizontal: 12, borderRadius: 20, backgroundColor: colors.lavender, justifyContent: 'center' },
  moveChipText: { fontSize: 13, fontWeight: '700', color: colors.accentDark },
  small: { fontSize: 13, color: colors.textMuted },
  totalCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, ...shadow },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  ringText: { flex: 1, gap: 4 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  action: { flex: 1, minHeight: 72, borderRadius: radius.md, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 4, padding: spacing.sm },
  actionDark: { backgroundColor: colors.accent },
  actionOn: { backgroundColor: colors.mint },
  actionIcon: { fontSize: 20 },
  actionText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  actionTextDark: { color: '#FFFFFF' },
  suggestion: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  suggestionText: { fontSize: 15, lineHeight: 21 },
  part: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, color: colors.textMuted, marginTop: spacing.sm },
  totalValue: { fontSize: 18, fontWeight: '700' },
  status: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  statusOver: { color: colors.warn },
  formCard: { backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  formRow: { flexDirection: 'row', gap: spacing.sm },
  input: {
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.card,
  },
  inputSmall: { flex: 1 },
  error: { fontSize: 14, color: colors.error },
  empty: { fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
  list: { gap: spacing.sm },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: 14,
  },
  entryName: { fontSize: 15, fontWeight: '600' },
  entryRight: { alignItems: 'flex-end', gap: 4 },
  entryKcal: { fontSize: 15, fontWeight: '600' },
  remove: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  moveInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
