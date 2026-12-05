import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Celebration, type CelebrationData } from '@/components/training/Celebration';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, fonts, MIN_TOUCH, pastels, radius, shadow, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { todayKey } from '@/lib/food-log/food-log';
import { validateProfile } from '@/lib/profile-validation';
import { addDays } from '@/lib/training/calendar';
import { findRecords } from '@/lib/training/report';
import { totalVolume } from '@/lib/training/training';
import {
  doneSets,
  elapsedMinutes,
  finishActive,
  formatClock,
  lastSetsByExercise,
  startActive,
  type ActiveSet,
  type ActiveWorkout,
} from '@/lib/training/active';

const t = tr.workout;

/**
 * Igangværende træningspas (trin 3): ur, afkrydsning af sæt, kg og pausetimer.
 * Passet gemmes løbende, så man kan forlade skærmen og fortsætte senere.
 */
export default function WorkoutScreen() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  const { ready, plan, active, setActive, addWorkouts, loadRecentStrength, loadRange } = useTraining();
  const { values } = useProfile();
  const profile = validateProfile(values);
  const weightKg = profile.ok ? profile.body.weightKg : null;

  const [now, setNow] = useState(Date.now());
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState<CelebrationData | null>(null);
  const [notFound, setNotFound] = useState(false);
  // Når passet afbrydes, må det ikke startes igen, mens skærmen lukker.
  const stopped = useRef(false);

  // Start et nyt pas, hvis der ikke allerede er et i gang.
  useEffect(() => {
    if (!ready || active || saved || stopped.current) return;
    const planDay = plan?.days.find((d) => d.id === day);
    if (!planDay) {
      setNotFound(true);
      return;
    }
    loadRecentStrength().then((history) => setActive(startActive(planDay, lastSetsByExercise(history))));
  }, [ready, active, saved, plan, day, loadRecentStrength, setActive]);

  // Uret tikker hvert sekund.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const update = (exerciseIndex: number, setIndex: number, change: Partial<ActiveSet>) => {
    if (!active) return;
    const next: ActiveWorkout = {
      ...active,
      exercises: active.exercises.map((e, ei) =>
        ei !== exerciseIndex ? e : { ...e, sets: e.sets.map((s, si) => (si === setIndex ? { ...s, ...change } : s)) },
      ),
    };
    setActive(next);
  };

  const toggle = (exerciseIndex: number, setIndex: number) => {
    if (!active) return;
    const set = active.exercises[exerciseIndex].sets[setIndex];
    update(exerciseIndex, setIndex, { done: !set.done });
    if (!set.done) setRestEndsAt(Date.now() + active.exercises[exerciseIndex].restSec * 1000);
    setMessage(null);
  };

  const addSet = (exerciseIndex: number) => {
    if (!active) return;
    setActive({
      ...active,
      exercises: active.exercises.map((e, ei) => {
        if (ei !== exerciseIndex) return e;
        const last = e.sets[e.sets.length - 1];
        return { ...e, sets: [...e.sets, { reps: last?.reps ?? '', kg: last?.kg ?? '', done: false }] };
      }),
    });
  };

  const finish = async () => {
    if (!active) return;
    const workout = finishActive(active);
    if (!workout) {
      setMessage(t.nothingDone);
      return;
    }
    // Rekorder findes ud fra historikken FØR dette pas gemmes.
    const history = await loadRecentStrength();
    const record = findRecords(workout, history)[0] ?? null;
    await addWorkouts([workout], weightKg, 'plan', active.planDayId);
    const today = todayKey();
    const [y, m, d] = today.split('-').map(Number);
    const monday = addDays(today, -((new Date(y, m - 1, d).getDay() + 6) % 7));
    const week = await loadRange(monday, today);
    setSaved({
      name: workout.name,
      minutes: workout.minutes,
      sets: workout.exercises.reduce((s, e) => s + e.sets.length, 0),
      volume: Math.round(totalVolume(workout.exercises)),
      record,
      weekDone: week.filter((e) => e.planDayId !== null).length,
      weekPlanned: plan?.daysPerWeek ?? null,
    });
    setActive(null);
  };

  const cancel = () =>
    Alert.alert(t.confirmCancelTitle, t.confirmCancelText, [
      { text: t.keepGoing, style: 'cancel' },
      {
        text: t.confirmCancel,
        style: 'destructive',
        onPress: () => {
          stopped.current = true;
          setActive(null);
          router.navigate('/training');
        },
      },
    ]);

  if (saved) {
    return <Celebration data={saved} onDone={() => router.navigate('/training')} />;
  }

  if (notFound && !active) {
    return (
      <Screen title={tr.trainingPlan.title} back backTo="/training" withTabBar={false}>
        <Text style={styles.muted}>{t.notFound}</Text>
      </Screen>
    );
  }

  if (!active) return <ActivityIndicator style={styles.fill} />;

  const progress = doneSets(active);
  const restLeft = restEndsAt ? restEndsAt - now : 0;

  return (
    <Screen title={active.dayName} back backTo="/training" withTabBar={false}>
      <View style={styles.clockCard} accessible accessibilityLabel={`${t.clock} ${formatClock(now - active.startedAt)}`}>
        <View>
          <Text style={styles.muted}>{t.clock}</Text>
          <Text style={styles.clock}>{formatClock(now - active.startedAt)}</Text>
        </View>
        <Pill label={t.sets(progress.done, progress.total)} strong />
      </View>

      {restLeft > 0 && (
        <View style={styles.restCard} accessibilityLiveRegion="polite">
          <Text style={styles.restText}>{t.rest(formatClock(restLeft))}</Text>
          <Button label={t.skipRest} variant="light" onPress={() => setRestEndsAt(null)} />
        </View>
      )}

      {active.exercises.map((e, ei) => (
        <View key={`${e.name}-${ei}`} style={[styles.exercise, { backgroundColor: pastels[ei % pastels.length] }]}>
          <View style={styles.exerciseHead}>
            <Text style={[styles.exerciseName, styles.fill]}>{e.name}</Text>
            <Link href={{ pathname: '/exercise', params: { day: active.planDayId, index: String(ei), name: e.name } }} asChild>
              <Pressable accessibilityRole="button" accessibilityLabel={tr.exercise.guideA11y(e.name)} style={styles.guideButton}>
                <Text style={styles.guideText}>{tr.exercise.seeGuide} ›</Text>
              </Pressable>
            </Link>
          </View>
          <Text style={styles.muted}>
            {t.target(e.targetReps)}
            {e.last ? ` · ${t.last(e.last)}` : ''}
          </Text>
          {e.note && <Text style={styles.note}>{e.note}</Text>}

          {e.sets.map((s, si) =>
            e.timed ? (
              // Tidsbaseret (fx løbetur): ingen kg – bare kryds af, når du er færdig.
              <View key={si} style={styles.setRow}>
                <Text style={styles.setLabel}>{si + 1}</Text>
                <Text style={[styles.fill, styles.timedText]}>{e.targetReps}</Text>
                <Pressable
                  onPress={() => toggle(ei, si)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: s.done }}
                  accessibilityLabel={t.markDone(si + 1)}
                  style={[styles.check, s.done && styles.checkDone]}
                >
                  <Text style={[styles.checkText, s.done && styles.checkTextDone]}>✓</Text>
                </Pressable>
              </View>
            ) : (
            <View key={si} style={styles.setRow}>
              <Text style={styles.setLabel}>{si + 1}</Text>
              <TextInput
                value={s.kg}
                onChangeText={(kg) => update(ei, si, { kg })}
                keyboardType="decimal-pad"
                placeholder={t.kg}
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={`${t.set(si + 1)} ${t.kg}`}
                style={styles.input}
              />
              <Text style={styles.muted}>{t.kg}</Text>
              <TextInput
                value={s.reps}
                onChangeText={(reps) => update(ei, si, { reps })}
                keyboardType="number-pad"
                placeholder="–"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={`${t.set(si + 1)} ${t.reps}`}
                style={styles.input}
              />
              <Text style={styles.muted}>×</Text>
              <Pressable
                onPress={() => toggle(ei, si)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: s.done }}
                accessibilityLabel={t.markDone(si + 1)}
                style={[styles.check, s.done && styles.checkDone]}
              >
                <Text style={[styles.checkText, s.done && styles.checkTextDone]}>✓</Text>
              </Pressable>
            </View>
            ),
          )}
          <Pressable onPress={() => addSet(ei)} accessibilityRole="button" style={styles.addSet}>
            <Text style={styles.addSetText}>{t.addSet}</Text>
          </Pressable>
        </View>
      ))}

      {message && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}
      <Text style={styles.muted}>{tr.history.minutes(elapsedMinutes(active, now))}</Text>
      <Button label={t.finish} variant="dark" onPress={finish} />
      <Button label={t.cancel} variant="outline" onPress={cancel} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  muted: { fontSize: 14, color: colors.textMuted },
  note: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic' },
  clockCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    ...shadow,
  },
  clock: { fontSize: 34, fontWeight: '700', fontVariant: ['tabular-nums'] },
  restCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    backgroundColor: colors.accent,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  restText: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  exercise: { borderRadius: radius.md, padding: spacing.md, gap: 6 },
  exerciseName: { fontSize: 18, fontWeight: '700' },
  exerciseHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  guideButton: { minHeight: MIN_TOUCH, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.8)', justifyContent: 'center' },
  guideText: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  setLabel: { width: 20, fontSize: 15, fontWeight: '700', textAlign: 'center' },
  input: {
    width: 72,
    minHeight: MIN_TOUCH,
    borderRadius: 12,
    backgroundColor: colors.card,
    paddingHorizontal: 10,
    fontSize: 17,
    fontFamily: fonts.medium,
    color: colors.text,
    textAlign: 'center',
  },
  check: {
    marginLeft: 'auto',
    width: MIN_TOUCH,
    height: MIN_TOUCH,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkDone: { backgroundColor: colors.accent, borderColor: colors.accent },
  timedText: { fontSize: 15, fontWeight: '600', color: colors.text },
  checkText: { fontSize: 20, fontWeight: '700', color: colors.accentDark },
  checkTextDone: { color: '#FFFFFF' },
  addSet: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  addSetText: { fontSize: 15, fontWeight: '600', color: colors.accentDark },
  error: { fontSize: 15, color: colors.error },
});
