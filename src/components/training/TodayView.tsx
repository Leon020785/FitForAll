import { BurnStatus } from '@/components/BurnStatus';
import { RecordCard } from '@/components/RecordCard';
import { Link } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, fonts, MIN_TOUCH, pastels, radius, shadow, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useProfile } from '@/context/ProfileContext';
import { CompareBars } from '@/components/CompareBars';
import { MotionFigure } from '@/components/figures/MotionFigure';
import { exerciseMotion } from '@/lib/figures/exercise-motion';
import { trend } from '@/lib/status/compare';
import { addDays } from '@/lib/training/calendar';
import { todayKey } from '@/lib/food-log/food-log';
import type { WorkoutEntry } from '@/lib/training/training';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { validateProfile } from '@/lib/profile-validation';
import { estimateMinutes, nextPlanDay, type PlanDay } from '@/lib/training/plan';
import {
  INTENSITY_MET,
  sumBurned,
  totalVolume,
  validateManualWorkout,
  type Intensity,
} from '@/lib/training/training';
import { Icon } from '@/components/ui/Icon';

const t = tr.training;
const INTENSITIES = Object.keys(INTENSITY_MET) as Intensity[];

/** "I dag": dagens aktiviteter og forbrænding. Logges via coachen, "Tilføj selv" eller et pas fra planen. */
export function TodayView({ header }: { header: ReactNode }) {
  const { entries, addWorkouts, removeWorkout, plan, active, loadRecentStrength, loadRange, revision } = useTraining();
  // Sidste gang med samme navn (fx "Padel") – til "Sidst / I dag" for alle sportsgrene.
  const [previous, setPrevious] = useState<Map<string, WorkoutEntry>>(new Map());
  useEffect(() => {
    const today = todayKey();
    loadRange(addDays(today, -90), addDays(today, -1))
      .then((list) => setPrevious(new Map(list.map((w) => [w.name.trim().toLowerCase(), w]))))
      .catch(() => undefined);
  }, [loadRange, revision]);
  const [next, setNext] = useState<PlanDay | null>(null);
  useEffect(() => {
    if (!plan) {
      setNext(null);
      return;
    }
    loadRecentStrength().then((history) => setNext(nextPlanDay(plan, history)));
  }, [plan, revision, loadRecentStrength]);
  const { values, sports } = useProfile();
  const { level } = useDetailLevel();
  const profile = validateProfile(values);
  const weightKg = profile.ok ? profile.body.weightKg : null;

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [minutes, setMinutes] = useState('');
  const [intensity, setIntensity] = useState<Intensity>('moderate');
  const [error, setError] = useState<'name' | 'minutes' | null>(null);

  const total = sumBurned(entries);

  const submit = () => {
    const result = validateManualWorkout({ name, minutes, intensity });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    addWorkouts([result.workout], weightKg, 'manual');
    setName('');
    setMinutes('');
    setError(null);
    setAdding(false);
  };

  return (
    <Screen subtitle={t.eyebrow} title={t.title}>
      {header}
      <RecordCard />
      <BurnStatus />

      {active ? (
        <View style={styles.banner}>
          <Text style={styles.bannerText}>⏱ {tr.trainingPlan.activeBanner(active.dayName)}</Text>
          <Link href="/workout" asChild>
            <Button label={tr.trainingPlan.continue} variant="dark" />
          </Link>
        </View>
      ) : (
        next && (
          <View style={styles.banner}>
            <Text style={styles.small}>{tr.trainingPlan.next}</Text>
            <Text style={styles.bannerText}>
              {next.name} · {tr.trainingPlan.about(estimateMinutes(next))}
            </Text>
            <Link href={{ pathname: '/workout', params: { day: next.id } }} asChild>
              <Button label={tr.trainingPlan.startNext(next.name)} variant="dark" />
            </Link>
          </View>
        )
      )}
      <View style={styles.totalCard} accessible accessibilityLabel={`${t.burned}: ${total.kcal} kcal`}>
        <Text style={styles.small}>{t.burned}</Text>
        <Text style={styles.totalValue}>{weightKg === null ? '–' : t.burnedValue(formatNumber(total.kcal))}</Text>
        <Text style={styles.small}>{t.minutes(total.minutes)}</Text>
        {weightKg === null && (
          <>
            <Text style={styles.small}>{t.noWeight}</Text>
            <Link href="/profile-edit" asChild>
              <Button label={tr.foodLog.goToProfile} variant="outline" />
            </Link>
          </>
        )}
      </View>

      <View style={styles.importCard}>
        <Text style={styles.importText}>{t.importWatchHint}</Text>
        <Link href={{ pathname: '/coach', params: { mode: 'training', photo: 'library' } }} asChild>
          <Button label={t.importWatch} variant="dark" />
        </Link>
      </View>

      <Link href={{ pathname: '/coach', params: { mode: 'training' } }} asChild>
        <Button label={t.tellCoach} icon="chat" variant="dark" />
      </Link>
      <Link href={{ pathname: '/coach', params: { mode: 'training', photo: 'camera' } }} asChild>
        <Button label={t.photoCoach} />
      </Link>

      {sports.length > 0 && !adding && (
        <View style={styles.sportBox}>
          <Text style={styles.label}>{tr.sports.quickLog}</Text>
          <View style={styles.sportRow}>
            {sports.map((sport) => (
              <Pressable
                key={sport}
                onPress={() => {
                  setName(tr.sports.names[sport]);
                  setAdding(true);
                }}
                accessibilityRole="button"
                style={styles.sportChip}
              >
                <Text style={styles.sportChipText}>+ {tr.sports.names[sport]}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {adding ? (
        <View style={styles.formCard}>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t.form.name}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t.form.name}
            style={styles.input}
          />
          <TextInput
            value={minutes}
            onChangeText={setMinutes}
            placeholder={t.form.minutes}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t.form.minutes}
            keyboardType="number-pad"
            style={styles.input}
          />
          <Text style={styles.label}>{t.form.intensity}</Text>
          <View style={styles.row} accessibilityRole="radiogroup">
            {INTENSITIES.map((i) => {
              const selected = i === intensity;
              return (
                <Pressable
                  key={i}
                  onPress={() => setIntensity(i)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  style={StyleSheet.flatten([styles.chip, selected && styles.chipSelected])}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {t.form.intensities[i]}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {error && (
            <Text style={styles.error} accessibilityLiveRegion="polite">
              {t.form.errors[error]}
            </Text>
          )}
          <View style={styles.row}>
            <Button label={t.form.add} style={styles.flex} onPress={submit} />
            <Button
              label={t.form.close}
              variant="outline"
              style={styles.flex}
              onPress={() => {
                setAdding(false);
                setError(null);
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
        entries.map((e, index) => (
          <View key={e.id} style={[styles.entry, { backgroundColor: pastels[index % pastels.length] }]}>
            <View style={styles.entryTop}>
              <MotionFigure motion={exerciseMotion({ name: e.name }, null, sports.find((x) => x !== 'strength') ?? null)} size={48} />
              <View style={styles.flex}>
                <Text style={styles.entryName}>{e.name}</Text>
                <Text style={styles.small}>
                  {e.time} · {t.minutes(e.minutes)}
                  {level === 'detailed' ? ` · MET ${String(e.met).replace('.', ',')}` : ''}
                </Text>
              </View>
              {e.kcal !== null && <Pill label={`${formatNumber(e.kcal)} kcal`} />}
              <Pressable
                onPress={() => removeWorkout(e.id)}
                accessibilityRole="button"
                accessibilityLabel={t.remove(e.name)}
                style={styles.remove}
              >
                <Icon name="close" size={18} color={colors.textMuted} />
              </Pressable>
            </View>
            {e.source !== 'gps' &&
              (() => {
                const prev = previous.get(e.name.trim().toLowerCase());
                if (!prev) return null;
                return (
                  <CompareBars
                    compact
                    rows={[
                      {
                        label: tr.compare.time,
                        now: e.minutes,
                        before: prev.minutes,
                        nowText: t.minutes(e.minutes),
                        beforeText: t.minutes(prev.minutes),
                        trend: trend(e.minutes, prev.minutes),
                      },
                    ]}
                  />
                );
              })()}
            {e.source === 'gps' && (
              <Link href={{ pathname: '/activity', params: { id: e.id } }} asChild>
                <Pressable accessibilityRole="link" style={styles.tripLink}>
                  <Text style={styles.tripLinkText}>{tr.gps.seeTrip}</Text>
                </Pressable>
              </Link>
            )}
            {e.exercises.map((x) => (
              <Text key={x.name} style={styles.exercise}>
                • {x.name}
                {x.sets.length > 0 ? `: ${x.sets.map((s) => `${s.reps}×${formatNumber(s.kg)} kg`).join(', ')}` : ''}
              </Text>
            ))}
            {level !== 'simple' && totalVolume(e.exercises) > 0 && (
              <Text style={styles.small}>{t.volume(formatNumber(totalVolume(e.exercises)))}</Text>
            )}
          </View>
        ))
      )}

      <Text style={styles.note}>{t.hverdagNote}</Text>
      <Text style={styles.note}>{t.note}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tripLink: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center' },
  tripLinkText: { fontSize: 14, fontWeight: '600', color: colors.accentDark, textDecorationLine: 'underline' },
  flex: { flex: 1 },
  small: { fontSize: 13, color: colors.textMuted },
  label: { fontSize: 15, fontWeight: '600' },
  importCard: { backgroundColor: colors.sky, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  importText: { fontSize: 14, lineHeight: 20 },
  sportBox: { gap: spacing.xs },
  sportRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  sportChip: { minHeight: MIN_TOUCH, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.mint, justifyContent: 'center' },
  sportChipText: { fontSize: 14, fontWeight: '600' },
  banner: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  bannerText: { fontSize: 17, fontWeight: '700' },
  totalCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 4, ...shadow },
  totalValue: { fontSize: 28, fontWeight: '700' },
  formCard: { backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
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
  row: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    flex: 1,
    minHeight: MIN_TOUCH,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: colors.accent },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  chipTextSelected: { color: '#FFFFFF' },
  error: { fontSize: 14, color: colors.error },
  empty: { fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
  entry: { borderRadius: radius.md, padding: 14, gap: 6 },
  entryTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  entryName: { fontSize: 16, fontWeight: '600' },
  exercise: { fontSize: 14, lineHeight: 20 },
  remove: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 13, lineHeight: 19, color: colors.textMuted, textAlign: 'center' },
});
