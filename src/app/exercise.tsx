import { Link, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, View } from 'react-native';

import { MotionFigure } from '@/components/figures/MotionFigure';
import { useProfile } from '@/context/ProfileContext';
import { exerciseMotion, templateIdFor } from '@/lib/figures/exercise-motion';
import { ExerciseImages } from '@/components/training/ExerciseImages';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { useExerciseGuide } from '@/hooks/useExerciseGuide';
import { tr } from '@/i18n';
import { EXERCISE_IMAGES_ENABLED, resolveExercise, videoSearchUrl, type Muscle } from '@/lib/exercises/library';
import { Alternatives } from '@/components/training/Alternatives';
import { alternativesFor } from '@/lib/exercises/alternatives';
import { Icon } from '@/components/ui/Icon';

/**
 * Guide til én øvelse: billeder af start og slut, muskler, trin og typiske fejl.
 * Åbnes fra træningsplanen (?day=&index=) eller fra et igangværende pas (?name=).
 */
export default function ExerciseScreen() {
  const t = tr.exercise;
  const { day, index, name: nameParam } = useLocalSearchParams<{ day?: string; index?: string; name?: string }>();
  const { plan, setPlan } = useTraining();
  const { sports } = useProfile();
  const mainSport = sports.find((x) => x !== 'strength') ?? null;
  const [swappedTo, setSwappedTo] = useState<string | null>(null);

  const planExercise = useMemo(() => {
    const d = plan?.days.find((x) => x.id === day);
    const byIndex = d?.exercises[Number(index)];
    if (byIndex) return byIndex;
    if (!nameParam) return null;
    const lower = nameParam.trim().toLowerCase();
    for (const x of plan?.days ?? []) {
      const found = x.exercises.find((e) => e.name.trim().toLowerCase() === lower);
      if (found) return found;
    }
    return { name: nameParam, sets: 0, reps: '', restSec: 0 };
  }, [plan, day, index, nameParam]);

  const library = useMemo(() => (planExercise ? resolveExercise(planExercise) : null), [planExercise]);
  const { state, retry } = useExerciseGuide(planExercise?.name ?? null, library);
  const alternatives = useMemo(() => (library ? alternativesFor(library) : []), [library]);
  // Åbnet fra planen: et alternativ kan erstatte øvelsen i planen.
  const inPlan = plan !== null && day !== undefined && plan.days.some((d) => d.id === day && d.exercises[Number(index)]);

  if (!planExercise) {
    return (
      <Screen back backFallback="/training" withTabBar={false}>
        <Text style={styles.muted}>{t.notFound}</Text>
      </Screen>
    );
  }

  const name = planExercise.name;
  const muscles: { key: Muscle; primary: boolean }[] = library
    ? [
        ...library.primary.map((key) => ({ key, primary: true })),
        ...library.secondary.slice(0, 3).map((key) => ({ key, primary: false })),
      ]
    : [];

  return (
    <Screen back backFallback="/training" withTabBar={false} title={name}>
      <View style={styles.figure}>
        <MotionFigure motion={exerciseMotion(planExercise, library, mainSport)} exercise={templateIdFor(name)} size={220} background={colors.lavender} label={tr.figures.a11y(name)} />
        <Text style={styles.figureNote}>{tr.figures.note}</Text>
      </View>
      {library ? (
        <ExerciseImages id={library.id} name={name} />
      ) : EXERCISE_IMAGES_ENABLED ? (
        <View style={styles.noImages}>
          <Text style={styles.muted}>{t.noImages}</Text>
        </View>
      ) : null}

      {planExercise.sets > 0 && <Text style={styles.muted}>{t.setsReps(planExercise.sets, planExercise.reps)}</Text>}

      {muscles.length > 0 && (
        <View style={styles.chips}>
          {muscles.map((m) => (
            <View key={m.key} style={[styles.chip, m.primary ? styles.chipPrimary : styles.chipSecondary]}>
              <Text style={[styles.chipText, m.primary ? styles.chipTextPrimary : styles.chipTextSecondary]}>
                {t.muscles[m.key]}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          {t.howTo}
        </Text>
        {state.status === 'loading' && (
          <View style={styles.loading} accessibilityLiveRegion="polite">
            <ActivityIndicator color={colors.accent} />
            <Text style={styles.muted}>{t.loadingGuide}</Text>
          </View>
        )}
        {state.status === 'ready' && state.guide.steps.map((step, i) => <Step key={i} n={i + 1} text={step} />)}
        {state.status === 'no-ai' && (
          <>
            {library?.instructions.map((step, i) => <Step key={i} n={i + 1} text={step} />)}
            <Text style={styles.note}>{t.englishNote}</Text>
            <Link href="/ai" asChild>
              <Button label={t.connectAi} variant="outline" />
            </Link>
          </>
        )}
        {state.status === 'error' && (
          <>
            <Text style={styles.muted}>{t.guideFailed}</Text>
            {library?.instructions.map((step, i) => <Step key={i} n={i + 1} text={step} />)}
            <Button label={t.retry} variant="outline" onPress={retry} />
          </>
        )}
      </View>

      {state.status === 'ready' && state.guide.avoid.length > 0 && (
        <View style={styles.avoid}>
          <Text style={styles.avoidTitle}>{t.avoid}</Text>
          <Text style={styles.avoidText}>{state.guide.avoid.join(' · ')}</Text>
        </View>
      )}

      <View style={styles.actions}>
        <Button
          label={t.video}
          icon="play"
          variant="outline"
          style={styles.flex}
          onPress={() => Linking.openURL(videoSearchUrl(library?.name ?? planExercise.en ?? name))}
        />
        <Link href={{ pathname: '/coach', params: { mode: 'training', q: t.askCoachText(name) } }} asChild>
          <Button label={t.askCoach} style={styles.flex} />
        </Link>
      </View>
      <Text style={styles.small}>{t.videoNote}</Text>

      {library && (
        <View style={styles.card}>
          <Text style={styles.cardTitle} accessibilityRole="header">
            {tr.alternatives.title}
          </Text>
          <Text style={styles.muted}>{tr.alternatives.hint}</Text>
          {swappedTo && (
            <View style={styles.swappedRow}>
              <Icon name="check" size={15} color={colors.success} />
              <Text style={styles.swapped} accessibilityLiveRegion="polite">
                {tr.alternatives.swapped(swappedTo)}
              </Text>
            </View>
          )}
          <Alternatives
            list={alternatives}
            actionLabel={inPlan ? tr.alternatives.swapInPlan : tr.alternatives.see}
            onPick={(alt) => {
              if (inPlan && plan) {
                const i = Number(index);
                setPlan({
                  ...plan,
                  days: plan.days.map((d) =>
                    d.id === day
                      ? { ...d, exercises: d.exercises.map((x, j) => (j === i ? { ...x, name: alt.name, ref: alt.id, en: alt.name } : x)) }
                      : d,
                  ),
                });
                setSwappedTo(alt.name);
              } else {
                router.push({ pathname: '/exercise', params: { name: alt.name } });
              }
            }}
          />
          <Text style={styles.small}>{tr.alternatives.namesNote}</Text>
        </View>
      )}
    </Screen>
  );
}

function Step({ n, text }: { n: number; text: string }) {
  return (
    <View style={styles.step}>
      <View style={styles.stepNumber}>
        <Text style={styles.stepNumberText}>{n}</Text>
      </View>
      <Text style={styles.stepText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  figure: { alignItems: 'center', gap: spacing.sm },
  figureNote: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
  swapped: { fontSize: 14, fontWeight: '600', color: colors.success },
  flex: { flex: 1 },
  muted: { color: colors.textMuted },
  small: { fontSize: 12, color: colors.textMuted, textAlign: 'center' },
  noImages: { height: 120, borderRadius: radius.lg, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center', padding: spacing.md },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  chipPrimary: { backgroundColor: colors.lavender },
  chipSecondary: { backgroundColor: colors.sky },
  chipText: { fontSize: 12, fontWeight: '600' },
  chipTextPrimary: { color: colors.fgViolet },
  chipTextSecondary: { color: colors.fgBlue },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 10 },
  cardTitle: { fontSize: 15, fontWeight: '600' },
  loading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  step: { flexDirection: 'row', gap: 10 },
  stepNumber: { width: 24, height: 24, borderRadius: 8, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  stepNumberText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  stepText: { flex: 1, fontSize: 14, lineHeight: 20 },
  note: { fontSize: 13, color: colors.textMuted },
  avoid: { backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.md, gap: 4 },
  avoidTitle: { fontSize: 14, fontWeight: '600', color: colors.warn },
  avoidText: { fontSize: 13, lineHeight: 19 },
  actions: { flexDirection: 'row', gap: spacing.sm },
  swappedRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
