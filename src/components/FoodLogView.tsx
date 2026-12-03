import { Link } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, fonts, MIN_TOUCH, radius, shadow, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useFoodLog } from '@/context/FoodLogContext';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { da } from '@/i18n/da';
import { calculateTdee } from '@/lib/energy';
import { sumEntries, validateManualEntry, type ManualInput } from '@/lib/food-log/food-log';
import { formatNumber, roundKcal } from '@/lib/format';
import { validateProfile } from '@/lib/profile-validation';
import { sumBurned } from '@/lib/training/training';

const t = da.foodLog;
const EMPTY_FORM: ManualInput = { name: '', kcal: '', protein: '', carbs: '', fat: '' };

/**
 * "Spist i dag" (US-14): for dem, der ikke vil have en kostplan, men bare spiser normalt.
 * Viser dagens total i forhold til dagsbehovet – fx for dem, der tror, de spiser nok.
 */
export function FoodLogView({ header }: { header: ReactNode }) {
  const { entries, addItems, removeEntry } = useFoodLog();
  const { values, activity } = useProfile();
  const { level } = useDetailLevel();

  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState<ManualInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<keyof typeof t.form.errors | null>(null);

  const profile = validateProfile(values);
  const { entries: workouts } = useTraining();
  const burned = sumBurned(workouts).kcal;
  const baseTarget = profile.ok ? roundKcal(calculateTdee(profile.body, activity)) : null;
  // Valgmulighed A: dagsbehov (hverdag) + dagens loggede træning.
  const target = baseTarget === null ? null : baseTarget + roundKcal(burned);
  const total = sumEntries(entries);
  const diff = target === null ? 0 : total.kcal - target;
  // Inden for ±5 % tæller som "nået".
  const reached = target !== null && Math.abs(diff) <= target * 0.05;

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

      <View
        style={styles.totalCard}
        accessible
        accessibilityLabel={target ? `${total.kcal} af ${target} kcal` : `${total.kcal} kcal`}
      >
        <View style={styles.totalRow}>
          <Text style={styles.small}>{t.eaten}</Text>
          <Text style={styles.totalValue}>
            {formatNumber(total.kcal)}{' '}
            <Text style={styles.small}>{target ? t.of(formatNumber(target)) : 'kcal'}</Text>
          </Text>
        </View>
        {target !== null && (
          <>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${Math.min(total.kcal / target, 1) * 100}%` }]} />
            </View>
            {burned > 0 && baseTarget !== null && (
              <Text style={styles.small}>
                {t.targetBreakdown(formatNumber(baseTarget), formatNumber(roundKcal(burned)))}
              </Text>
            )}
            <Text style={[styles.status, !reached && diff > 0 && styles.statusOver]}>
              {reached ? t.reached : diff < 0 ? t.missing(formatNumber(-diff)) : t.over(formatNumber(diff))}
            </Text>
          </>
        )}
        {level !== 'simple' && (
          <Text style={styles.small}>
            {level === 'detailed' ? t.macros(total.proteinG, total.carbsG, total.fatG) : t.protein(total.proteinG)}
          </Text>
        )}
        {target === null && (
          <>
            <Text style={styles.small}>{t.noProfile}</Text>
            <Link href="/profile-edit" asChild>
              <Button label={t.goToProfile} variant="outline" />
            </Link>
          </>
        )}
      </View>

      <Link href={{ pathname: '/coach', params: { mode: 'log' } }} asChild>
        <Button label={`💬 ${t.tellCoach}`} variant="dark" />
      </Link>

      <Link href={{ pathname: '/coach', params: { mode: 'log', photo: 'camera' } }} asChild>
        <Button label={t.photoCoach} />
      </Link>

      {adding ? (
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
      ) : (
        <Button label={t.addSelf} variant="outline" onPress={() => setAdding(true)} />
      )}

      {entries.length === 0 ? (
        <Text style={styles.empty}>{t.empty}</Text>
      ) : (
        <View style={styles.list}>
          {entries.map((e) => (
            <View key={e.id} style={styles.entry}>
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
                {e.source === 'ai' && <Pill label={t.estimated} />}
              </View>
              <Pressable
                onPress={() => removeEntry(e.id)}
                accessibilityRole="button"
                accessibilityLabel={t.remove(e.name)}
                style={styles.remove}
              >
                <Text style={styles.removeText}>×</Text>
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.note}>{t.note}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  small: { fontSize: 13, color: colors.textMuted },
  totalCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, ...shadow },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  totalValue: { fontSize: 18, fontWeight: '700' },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.ringTrack, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.ringEnd },
  status: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  statusOver: { color: '#9A3412' },
  formCard: { backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  formRow: { flexDirection: 'row', gap: spacing.sm },
  input: {
    minHeight: 48,
    borderWidth: 1.5,
    borderColor: '#C9CEC6',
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
  removeText: { fontSize: 22, color: colors.textMuted },
  note: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
});
