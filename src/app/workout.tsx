import { WarmupCard } from '@/components/training/WarmupCard';
import { compareSet, GOAL_RANGE, goalFromPlan, LIFT_GOALS, suggestForGoal, type LiftGoal } from '@/lib/training/progression';
import { getValue, setValue } from '@/lib/db';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Celebration, type CelebrationData } from '@/components/training/Celebration';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, fonts, isDark, MIN_TOUCH, pastels, radius, shadow, spacing } from '@/constants/theme';
import { CompareBars } from '@/components/CompareBars';
import { MotionFigure } from '@/components/figures/MotionFigure';
import { LivePhoto } from '@/components/ui/LivePhoto';
import { dayPhotos } from '@/constants/photos';
import { useProfile } from '@/context/ProfileContext';
import { exerciseMotion, templateIdFor } from '@/lib/figures/exercise-motion';
import { trend, volume } from '@/lib/status/compare';
import { formatNumber } from '@/lib/format';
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
  addCustomExercise,
  swapExercise,
  startActive,
  type ActiveSet,
  type ActiveWorkout,
} from '@/lib/training/active';
import { getExercise, resolveExercise } from '@/lib/exercises/library';
import { stretchesFor } from '@/lib/stretches';
import { Alternatives } from '@/components/training/Alternatives';
import { alternativesFor } from '@/lib/exercises/alternatives';
import { Icon } from '@/components/ui/Icon';

const t = tr.workout;
const GOAL_KEY = 'lift_goal_v1';

/** Kg og gentagelser fra et sæt i tekstfelterne (komma eller punktum). */
const toSet = (s: { reps: string; kg: string }) => ({ reps: Number(s.reps) || 0, kg: Number(s.kg.replace(',', '.')) || 0 });
const fmtKg = (kg: number) => String(kg).replace('.', ',');

/**
 * Igangværende træningspas (trin 3): ur, afkrydsning af sæt, kg og pausetimer.
 * Passet gemmes løbende, så man kan forlade skærmen og fortsætte senere.
 */
export default function WorkoutScreen() {
  const { day } = useLocalSearchParams<{ day?: string }>();
  const { ready, plan, active, setActive, updateActive, startActiveIfNone, addWorkouts, loadRecentStrength, loadRange } = useTraining();
  const { values, sports } = useProfile();
  // Til generelle pas ("Holdtræning eller kamp"): figuren for brugerens sport.
  const mainSport = sports.find((x) => x !== 'strength') ?? null;
  const profile = validateProfile(values);
  const weightKg = profile.ok ? profile.body.weightKg : null;

  const [now, setNow] = useState(Date.now());
  const [restEndsAt, setRestEndsAt] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState<CelebrationData | null>(null);
  const [notFound, setNotFound] = useState(false);
  // Egen øvelse (fx mave eller en maskine, der ikke er i planen).
  const [adding, setAdding] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customTimed, setCustomTimed] = useState(false);
  const [customSets, setCustomSets] = useState(3);
  const [customMinutes, setCustomMinutes] = useState(1);
  const [customError, setCustomError] = useState(false);
  // Når passet afbrydes, må det ikke startes igen, mens skærmen lukker.
  const stopped = useRef(false);
  // Dagens mål (styrke, muskler, udholdenhed) – huskes til næste gang. 'auto' = følg planen.
  const [goalChoice, setGoalChoice] = useState<LiftGoal | 'auto'>('auto');
  useEffect(() => {
    getValue(GOAL_KEY)
      .then((v) => {
        if (v === 'auto' || LIFT_GOALS.includes(v as LiftGoal)) setGoalChoice(v as LiftGoal | 'auto');
      })
      .catch(() => undefined);
  }, []);
  const chooseGoal = (g: LiftGoal | 'auto') => {
    setGoalChoice(g);
    setValue(GOAL_KEY, g).catch(() => undefined);
  };
  const liftGoal: LiftGoal | null = goalChoice === 'auto' ? goalFromPlan(plan?.goal) : goalChoice;

  // Start et nyt pas, hvis der ikke allerede er et i gang.
  useEffect(() => {
    if (!ready || active || saved || stopped.current) return;
    const planDay = plan?.days.find((d) => d.id === day);
    if (!planDay) {
      setNotFound(true);
      return;
    }
    // Et gemt pas må aldrig overskrives – også hvis det dukker op, mens historikken hentes.
    loadRecentStrength().then((history) => startActiveIfNone(startActive(planDay, lastSetsByExercise(history))));
  }, [ready, active, saved, plan, day, loadRecentStrength, startActiveIfNone]);

  // Uret tikker hvert sekund.
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // "Byt": hvilken øvelse viser lige nu sine alternativer.
  const [altOpen, setAltOpen] = useState<number | null>(null);
  /** Øvelsen i biblioteket: byttet øvelse via ref, ellers planens øvelse (har engelsk navn/id). */
  const libraryFor = (ei: number) => {
    const e = active?.exercises[ei];
    if (!e) return null;
    if (e.ref) return getExercise(e.ref);
    const planEx = plan?.days.find((d) => d.id === active?.planDayId)?.exercises.find((x) => x.name === e.name);
    return resolveExercise(planEx ?? { name: e.name });
  };

  // Alle ændringer bygger på den nyeste udgave af passet (updateActive), så et flueben
  // aldrig bliver overskrevet af en ændring, der kom lige før eller efter.
  const update = (exerciseIndex: number, setIndex: number, change: Partial<ActiveSet>) =>
    updateActive(
      (a): ActiveWorkout => ({
        ...a,
        exercises: a.exercises.map((e, ei) =>
          ei !== exerciseIndex ? e : { ...e, sets: e.sets.map((s, si) => (si === setIndex ? { ...s, ...change } : s)) },
        ),
      }),
    );

  /** "Brug forslaget": dagens kg og gentagelser i alle sæt, der ikke er færdige endnu. */
  const applySuggestion = (exerciseIndex: number, kg: number | null, reps: number) =>
    updateActive(
      (a): ActiveWorkout => ({
        ...a,
        exercises: a.exercises.map((e, ei) =>
          ei !== exerciseIndex
            ? e
            : { ...e, sets: e.sets.map((s) => (s.done ? s : { ...s, reps: String(reps), ...(kg !== null ? { kg: fmtKg(kg) } : {}) })) },
        ),
      }),
    );

  const toggle = (exerciseIndex: number, setIndex: number) => {
    let nowDone = false;
    let rest = 0;
    updateActive((a): ActiveWorkout => {
      const ex = a.exercises[exerciseIndex];
      const set = ex?.sets[setIndex];
      if (!set) return a;
      nowDone = !set.done;
      rest = ex.restSec;
      return {
        ...a,
        exercises: a.exercises.map((e, ei) =>
          ei !== exerciseIndex ? e : { ...e, sets: e.sets.map((s, si) => (si === setIndex ? { ...s, done: nowDone } : s)) },
        ),
      };
    });
    if (nowDone) setRestEndsAt(Date.now() + rest * 1000);
    setMessage(null);
  };

  const addSet = (exerciseIndex: number) =>
    updateActive((a) => ({
      ...a,
      exercises: a.exercises.map((e, ei) => {
        if (ei !== exerciseIndex) return e;
        const last = e.sets[e.sets.length - 1];
        return { ...e, sets: [...e.sets, { reps: last?.reps ?? '', kg: last?.kg ?? '', done: false }] };
      }),
    }));

  const addCustom = () => {
    if (!active) return;
    if (!customName.trim()) return setCustomError(true);
    updateActive((a) => addCustomExercise(a, { name: customName, timed: customTimed, sets: customSets, minutes: customMinutes }) ?? a);
    setAdding(false);
    setCustomName('');
    setCustomTimed(false);
    setCustomSets(3);
    setCustomMinutes(1);
    setCustomError(false);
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
      stretches: stretchesFor(
        // Planens øvelser har engelsk navn/id, så de findes sikrest i biblioteket.
        [
          ...new Set(
            [...(plan?.days.find((d) => d.id === active.planDayId)?.exercises ?? []), ...workout.exercises.map((e) => ({ name: e.name }))].flatMap(
              (e) => resolveExercise(e)?.primary ?? [],
            ),
          ),
        ],
        workout.type === 'cardio',
      ),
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
    return (
      <Celebration
        data={saved}
        onDone={() => router.navigate('/training')}
        onStretch={() => router.replace({ pathname: '/stretch', params: { s: saved.stretches.join(',') } })}
      />
    );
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
    <Screen
      title={active.dayName}
      back
      backTo="/training"
      withTabBar={false}
      floating={
        // Pausen svæver nederst, så den ses, uanset hvor man er rullet hen.
        restLeft > 0 ? (
          <View style={styles.restCard} accessibilityLiveRegion="polite">
            <Text style={styles.restText}>{t.rest(formatClock(restLeft))}</Text>
            <Button label={t.skipRest} variant="light" onPress={() => setRestEndsAt(null)} />
          </View>
        ) : undefined
      }
    >
      {(() => {
        // Foto øverst, der viser hvad passet handler om (fx bænkpres til Push, tennis til tennis).
        const p = dayPhotos(
          plan?.days.find((d) => d.id === active.planDayId) ?? { id: '', name: active.dayName },
          plan?.sport,
          profile.ok ? profile.body.ageYears : null,
          values.sex,
          0,
        );
        return (
          <View style={styles.hero} importantForAccessibility="no-hide-descendants">
            <LivePhoto photos={p} />
          </View>
        );
      })()}
      <View style={styles.clockCard} accessible accessibilityLabel={`${t.clock} ${formatClock(now - active.startedAt)}`}>
        <View>
          <Text style={styles.muted}>{t.clock}</Text>
          <Text style={styles.clock}>{formatClock(now - active.startedAt)}</Text>
        </View>
        <Pill label={t.sets(progress.done, progress.total)} strong />
      </View>

      {progress.done === 0 && (
        <WarmupCard
          firstMotion={active.exercises[0] ? exerciseMotion(active.exercises[0], libraryFor(0), mainSport) : null}
          firstExercise={active.exercises.find((x) => !x.timed)?.name ?? null}
          firstKg={(() => {
            const first = active.exercises.find((x) => !x.timed);
            const kg = first ? Number((first.sets[0]?.kg ?? '').replace(',', '.')) : 0;
            return kg > 0 ? kg : null;
          })()}
        />
      )}

      {active.exercises.some((x) => !x.timed) && (
        <View style={styles.goalCard}>
          <Text style={styles.goalTitle}>{t.goalTitle}</Text>
          <View style={styles.goalChips}>
            {(['auto', ...LIFT_GOALS] as const).map((g) => {
              const on = goalChoice === g;
              return (
                <Pressable
                  key={g}
                  onPress={() => chooseGoal(g)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  style={[styles.goalChip, on && styles.goalChipOn]}
                >
                  <Text style={[styles.goalChipText, on && styles.goalChipTextOn]}>{g === 'auto' ? t.goalAuto : t.goals[g]}</Text>
                </Pressable>
              );
            })}
          </View>
          {liftGoal && <Text style={styles.muted}>{t.goalWhy[liftGoal]}</Text>}
        </View>
      )}

      {active.exercises.map((e, ei) => (
        <View key={`${e.name}-${ei}`} style={[styles.exercise, { backgroundColor: pastels[ei % pastels.length] }]}>
          <View style={styles.exerciseHead}>
            <MotionFigure
              motion={exerciseMotion(e, libraryFor(ei), mainSport)}
              exercise={templateIdFor(e.name)}
              size={72}
              label={tr.figures.a11y(e.name)}
            />
            <View style={[styles.fill, styles.headText]}>
              <Text style={styles.exerciseName}>{e.name}</Text>
              <View style={styles.headButtons}>
                {!e.timed && (
                  <Pressable
                    onPress={() => setAltOpen(altOpen === ei ? null : ei)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded: altOpen === ei }}
                    style={styles.guideButton}
                  >
                    <Text style={styles.guideText}>{altOpen === ei ? tr.alternatives.swapHide : tr.alternatives.swap}</Text>
                  </Pressable>
                )}
                <Link
                  href={{
                    pathname: '/exercise',
                    // En byttet øvelse findes på navnet – ikke på planens plads.
                    params: e.ref ? { name: e.name } : { day: active.planDayId, index: String(ei), name: e.name },
                  }}
                  asChild
                >
                  <Pressable accessibilityRole="button" accessibilityLabel={tr.exercise.guideA11y(e.name)} style={styles.guideButton}>
                    <Text style={styles.guideText}>{tr.exercise.seeGuide} ›</Text>
                  </Pressable>
                </Link>
              </View>
            </View>
          </View>
          {(() => {
            const target = liftGoal && !e.timed ? `${GOAL_RANGE[liftGoal].min}–${GOAL_RANGE[liftGoal].max}` : e.targetReps;
            return (target !== '' || e.last) && (
            <Text style={styles.muted}>
              {target !== '' ? t.target(target) : ''}
              {target !== '' && e.last ? ' · ' : ''}
              {e.last ? t.last(e.last) : ''}
            </Text>
            );
          })()}
          {e.note && <Text style={styles.note}>{e.note}</Text>}
          {!e.timed &&
            (() => {
              const sug = suggestForGoal(e.lastSets, e.targetReps, liftGoal);
              if (!sug) return null;
              const text =
                sug.kind === 'switch' && liftGoal
                  ? t.sugSwitch(fmtKg(sug.kg), sug.reps, t.goals[liftGoal])
                  : sug.kind === 'addWeight'
                  ? t.sugWeight(fmtKg(sug.kg), sug.reps)
                  : sug.kind === 'addReps'
                    ? t.sugReps(fmtKg(sug.kg), sug.reps)
                    : sug.kind === 'repeat' || sug.kind === 'switch'
                      ? t.sugRepeat(fmtKg(sug.kg), sug.reps)
                      : t.sugBodyweight(sug.reps);
              return (
                <View style={styles.sugBox}>
                  <Icon name="trophy" size={16} />
                  <Text style={styles.sugText}>{text}</Text>
                  <Pressable
                    onPress={() => applySuggestion(ei, 'kg' in sug ? sug.kg : null, sug.reps)}
                    accessibilityRole="button"
                    accessibilityLabel={t.useSuggestionLabel(e.name)}
                    style={styles.sugUse}
                  >
                    <Text style={styles.sugUseText}>{t.useSuggestion}</Text>
                  </Pressable>
                </View>
              );
            })()}
          {altOpen === ei && (
            <View style={styles.altBox}>
              <Text style={styles.muted}>{tr.alternatives.hint}</Text>
              <Alternatives
                list={(() => {
                  const lib = libraryFor(ei);
                  return lib ? alternativesFor(lib) : [];
                })()}
                actionLabel={tr.alternatives.use}
                onPick={(alt) => {
                  updateActive((a) => swapExercise(a, ei, { name: alt.name, ref: alt.id }));
                  setAltOpen(null);
                }}
              />
            </View>
          )}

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
                  <Icon name="check" size={20} color={s.done ? '#FFFFFF' : colors.accentDark} />
                </Pressable>
              </View>
            ) : (
            <View key={si} style={styles.setWrap}>
            <View style={styles.setRow}>
              <Text style={styles.setLabel}>{si + 1}</Text>
              <TextInput
                value={s.kg}
                onChangeText={(kg) => update(ei, si, { kg })}
                keyboardType="decimal-pad"
                placeholder="–"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={`${t.set(si + 1)} ${t.kg}`}
                style={styles.input}
              />
              <Text style={styles.muted}>{t.kg} ×</Text>
              <TextInput
                value={s.reps}
                onChangeText={(reps) => update(ei, si, { reps })}
                keyboardType="number-pad"
                placeholder="–"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel={`${t.set(si + 1)} ${t.reps}`}
                style={styles.input}
              />
              <Text style={[styles.muted, styles.fill]}>{t.repsShort}</Text>
              <Pressable
                onPress={() => toggle(ei, si)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: s.done }}
                accessibilityLabel={t.markDone(si + 1)}
                style={[styles.check, s.done && styles.checkDone]}
              >
                <Icon name="check" size={20} color={s.done ? '#FFFFFF' : colors.accentDark} />
              </Pressable>
            </View>
            {(() => {
              const before = e.lastSets?.[Math.min(si, e.lastSets.length - 1)];
              if (!before) return null;
              const result = s.done ? compareSet(toSet(s), before) : null;
              return (
                <Text
                  style={[styles.setLast, result === 'better' && styles.setBetter]}
                  accessibilityLiveRegion={result ? 'polite' : undefined}
                >
                  {result ? t.result[result] : t.setLast(fmtKg(before.kg), before.reps)}
                </Text>
              );
            })()}
            </View>
            ),
          )}
          {!e.timed &&
            e.lastSets &&
            e.lastSets.length > 0 &&
            (() => {
              // Søjlerne vokser, mens sættene krydses af – målet er at nå "Sidst".
              const before = volume(e.lastSets);
              const done = e.sets.filter((x) => x.done).map(toSet);
              const now = volume(done);
              const unit = before.unit === 'kg' ? ' kg' : '';
              const nowValue = before.unit === 'kg' && now.unit === 'reps' ? 0 : now.value;
              return (
                <CompareBars
                  compact
                  rows={[
                    {
                      label: before.unit === 'kg' ? tr.compare.volume : tr.compare.reps,
                      before: before.value,
                      now: nowValue,
                      beforeText: `${formatNumber(before.value)}${unit}`,
                      nowText: `${formatNumber(nowValue)}${unit}`,
                      // Undervejs vises kun "bedre" (grøn) – først når alle sæt er taget, kan det blive "under".
                      trend:
                        done.length === e.sets.length
                          ? trend(nowValue, before.value)
                          : trend(nowValue, before.value) === 'better'
                            ? 'better'
                            : 'same',
                    },
                  ]}
                />
              );
            })()}
          <Pressable onPress={() => addSet(ei)} accessibilityRole="button" style={styles.addSet}>
            <Text style={styles.addSetText}>{t.addSet}</Text>
          </Pressable>
        </View>
      ))}

      {adding ? (
        <View style={styles.customCard}>
          <Text style={styles.exerciseName} accessibilityRole="header">
            {t.customTitle}
          </Text>
          <Text style={styles.muted}>{t.customName}</Text>
          <TextInput
            value={customName}
            onChangeText={(v) => {
              setCustomName(v);
              setCustomError(false);
            }}
            placeholder={t.customPlaceholder}
            placeholderTextColor={colors.textMuted}
            accessibilityLabel={t.customName}
            style={styles.nameInput}
            autoFocus
          />
          <View style={styles.chips}>
            {t.customSuggestions.map((sug) => (
              <Pressable
                key={sug}
                onPress={() => {
                  setCustomName(sug);
                  setCustomError(false);
                  if (sug === t.customSuggestions[1]) setCustomTimed(true);
                }}
                accessibilityRole="button"
                style={styles.chip}
              >
                <Text style={styles.chipText}>{sug}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.kindRow} accessibilityRole="radiogroup">
            {([false, true] as const).map((timed) => (
              <Pressable
                key={String(timed)}
                onPress={() => setCustomTimed(timed)}
                accessibilityRole="radio"
                accessibilityState={{ selected: customTimed === timed }}
                style={StyleSheet.flatten([styles.kind, customTimed === timed && styles.kindOn])}
              >
                <Text style={StyleSheet.flatten([styles.kindText, customTimed === timed && styles.kindTextOn])}>
                  {timed ? t.kindTime : t.kindReps}
                </Text>
              </Pressable>
            ))}
          </View>
          <Stepper label={t.customSets} value={customSets} onChange={setCustomSets} min={1} max={10} />
          {customTimed ? (
            <Stepper label={t.customMinutes} value={customMinutes} onChange={setCustomMinutes} min={1} max={60} />
          ) : (
            <Text style={styles.muted}>{t.kgOptional}</Text>
          )}
          {customError && <Text style={styles.error}>{t.customMissing}</Text>}
          <View style={styles.kindRow}>
            <Button label={t.customCancel} variant="outline" style={styles.fill} onPress={() => setAdding(false)} />
            <Button label={t.customAdd} style={styles.fill} onPress={addCustom} />
          </View>
        </View>
      ) : (
        <Button label={t.addExercise} variant="outline" onPress={() => setAdding(true)} />
      )}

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

/** − tal + med store knapper (nemme at ramme med svedige fingre). */
function Stepper({ label, value, onChange, min, max }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number }) {
  return (
    <View style={styles.stepRow}>
      <Text style={[styles.fill, styles.stepLabel]}>{label}</Text>
      <Pressable
        onPress={() => onChange(Math.max(min, value - 1))}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${t.fewer}`}
        style={styles.stepBtn}
      >
        <Text style={styles.stepBtnText}>−</Text>
      </Pressable>
      <Text style={styles.stepValue} accessibilityLiveRegion="polite">
        {value}
      </Text>
      <Pressable
        onPress={() => onChange(Math.min(max, value + 1))}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${t.more}`}
        style={styles.stepBtn}
      >
        <Text style={styles.stepBtnText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { height: 160, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.lavender },
  altBox: { gap: 6, backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.6)', borderRadius: 12, padding: 10 },
  fill: { flex: 1 },
  customCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, ...shadow },
  nameInput: {
    minHeight: MIN_TOUCH,
    borderRadius: 12,
    backgroundColor: colors.lavender,
    paddingHorizontal: 14,
    fontSize: 16,
    fontFamily: fonts.medium,
    color: colors.text,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 40, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.lavender, justifyContent: 'center' },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  kindRow: { flexDirection: 'row', gap: spacing.sm },
  kind: { flex: 1, minHeight: MIN_TOUCH, borderRadius: 12, borderWidth: 1.5, borderColor: colors.border, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 },
  kindOn: { borderColor: colors.accent, backgroundColor: colors.accentTint },
  kindText: { fontSize: 14, color: colors.text, textAlign: 'center' },
  kindTextOn: { fontWeight: '700', color: colors.accentDark },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepLabel: { fontSize: 15, color: colors.text },
  stepBtn: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 22, fontWeight: '700', color: colors.accentDark },
  stepValue: { minWidth: 36, textAlign: 'center', fontSize: 20, fontWeight: '700', color: colors.text },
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
    ...shadow,
  },
  restText: { fontSize: 18, fontWeight: '700', color: '#FFFFFF', fontVariant: ['tabular-nums'] },
  exercise: { borderRadius: radius.md, padding: spacing.md, gap: 6 },
  exerciseName: { fontSize: 18, fontWeight: '700' },
  exerciseHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headText: { gap: spacing.sm },
  headButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  guideButton: { minHeight: MIN_TOUCH, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.8)', justifyContent: 'center' },
  guideText: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  setRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  setWrap: { gap: 2 },
  setLast: { fontSize: 12, color: colors.textMuted, marginLeft: 28 },
  setBetter: { color: colors.accentDark, fontWeight: '700' },
  goalCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  goalTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  goalChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs },
  goalChip: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.border },
  goalChipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  goalChipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  goalChipTextOn: { color: '#FFFFFF' },
  sugBox: { flexDirection: 'row', gap: 8, alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.sm, padding: 10 },
  sugUse: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.accent },
  sugUseText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  sugText: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '600' },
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
  addSet: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  addSetText: { fontSize: 15, fontWeight: '600', color: colors.accentDark },
  error: { fontSize: 15, color: colors.error },
});
