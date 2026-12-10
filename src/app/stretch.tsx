import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Vibration, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { useMarkFeature } from '@/hooks/useDiscover';
import { tr } from '@/i18n';
import { resolveExercise, type Muscle } from '@/lib/exercises/library';
import { validateProfile } from '@/lib/profile-validation';
import { holdSeconds, parseStretchIds, stretchesFor, TWO_SIDED, type StretchId } from '@/lib/stretches';
import type { WorkoutEntry } from '@/lib/training/training';
import { Icon } from '@/components/ui/Icon';

/** Musklerne fra dagens træning (styrkeøvelser, der findes i øvelsesbiblioteket). */
function musclesFrom(entries: WorkoutEntry[]): { muscles: Muscle[]; cardio: boolean } {
  const muscles = new Set<Muscle>();
  let cardio = false;
  for (const e of entries) {
    if (e.type === 'cardio') cardio = true;
    for (const ex of e.exercises) resolveExercise({ name: ex.name })?.primary.forEach((m) => muscles.add(m));
  }
  return { muscles: [...muscles], cardio };
}

/**
 * "Stræk ud": 3–6 udstrækninger efter træning med en timer pr. udstrækning.
 * Param s = liste af udstræknings-id'er; mangler den, vælges ud fra dagens træning.
 */
export default function StretchScreen() {
  useMarkFeature('stretch');
  const t = tr.stretch;
  const params = useLocalSearchParams<{ s?: string }>();
  const { entries } = useTraining();
  const { values } = useProfile();
  const profile = validateProfile(values);
  const hold = holdSeconds(profile.ok ? profile.body.ageYears : null);

  const list = useMemo<StretchId[]>(() => {
    const fromParams = parseStretchIds(params.s);
    if (fromParams.length > 0) return fromParams;
    const { muscles, cardio } = musclesFrom(entries);
    return stretchesFor(muscles, cardio);
  }, [params.s, entries]);

  const [done, setDone] = useState<StretchId[]>([]);
  const [current, setCurrent] = useState<StretchId | null>(null);
  const [left, setLeft] = useState(0);
  const [side, setSide] = useState<1 | 2>(1);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const stop = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setRunning(false);
  };
  useEffect(() => stop, []);

  // Tæl ned; skift side eller marker som lavet, når tiden er gået.
  useEffect(() => {
    if (!running || left > 0 || !current) return;
    Vibration.vibrate(200);
    if (TWO_SIDED[current] && side === 1) {
      setSide(2);
      setLeft(hold);
      return;
    }
    stop();
    setDone((d) => (d.includes(current) ? d : [...d, current]));
    setCurrent(null);
  }, [left, running, current, side, hold]);

  const start = (id: StretchId) => {
    stop();
    setCurrent(id);
    setSide(1);
    setLeft(hold);
    setRunning(true);
    timer.current = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
  };

  const togglePause = () => {
    if (running) return stop();
    setRunning(true);
    timer.current = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000);
  };

  const allDone = list.every((id) => done.includes(id));

  return (
    <Screen title={t.title} subtitle={t.subtitle} back backFallback="/training" withTabBar={false}>
      <Text style={styles.intro}>{t.intro(hold)}</Text>

      {list.map((id, i) => {
        const item = t.items[id];
        const isDone = done.includes(id);
        const active = current === id;
        return (
          <View key={id} style={[styles.card, active && styles.cardActive, isDone && styles.cardDone]}>
            <View style={styles.head}>
              <View style={[styles.num, isDone && styles.numDone]}>
                {isDone ? <Icon name="check" size={15} color="#FFFFFF" /> : <Text style={styles.numText}>{i + 1}</Text>}
              </View>
              <View style={styles.flex}>
                <Text style={styles.name} accessibilityRole="header">
                  {item.name}
                </Text>
                <Text style={styles.meta}>
                  {t.seconds(hold)}
                  {TWO_SIDED[id] ? ` · ${t.perSide}` : ''}
                </Text>
              </View>
            </View>
            <Text style={styles.how}>{item.how}</Text>

            {active ? (
              <View style={styles.timerRow}>
                <View style={styles.flex}>
                  {TWO_SIDED[id] && <Text style={styles.side}>{t.side(side)}</Text>}
                  <Text style={styles.count} accessibilityLiveRegion="polite">
                    {t.seconds(left)}
                  </Text>
                </View>
                <Pressable onPress={togglePause} accessibilityRole="button" style={styles.smallButton}>
                  <Text style={styles.smallButtonText}>{running ? t.pause : '▶\uFE0E'}</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    stop();
                    setDone((d) => [...d, id]);
                    setCurrent(null);
                  }}
                  accessibilityRole="button"
                  style={styles.smallButton}
                >
                  <Text style={styles.smallButtonText}>{t.done}</Text>
                </Pressable>
              </View>
            ) : !isDone ? (
              <View style={styles.row}>
                <Pressable onPress={() => start(id)} accessibilityRole="button" style={styles.startButton}>
                  <Text style={styles.startText}>{t.start(hold)}</Text>
                </Pressable>
                <Pressable onPress={() => setDone((d) => [...d, id])} accessibilityRole="button" style={styles.smallButton}>
                  <Text style={styles.smallButtonText}>{t.markDone}</Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        );
      })}

      {allDone && <Text style={styles.allDone}>{t.allDone}</Text>}
      <Button label={t.finish} variant={allDone ? 'dark' : 'light'} onPress={() => router.navigate('/training')} />

      <View style={styles.why}>
        <Text style={styles.whyTitle}>{t.why}</Text>
        <Text style={styles.how}>{t.whyText}</Text>
        <Text style={styles.small}>{t.source}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  intro: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, borderWidth: 2, borderColor: 'transparent' },
  cardActive: { borderColor: colors.accent },
  cardDone: { opacity: 0.7 },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  num: { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center' },
  numDone: { backgroundColor: colors.successFill },
  numText: { fontSize: 14, fontWeight: '700', color: colors.accentDark },
  name: { fontSize: 16, fontWeight: '700', color: colors.text },
  meta: { fontSize: 13, color: colors.textMuted },
  how: { fontSize: 14, lineHeight: 21, color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  startButton: { minHeight: MIN_TOUCH, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.accent, justifyContent: 'center' },
  startText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  smallButton: { minHeight: MIN_TOUCH, minWidth: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center' },
  smallButtonText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  side: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  count: { fontSize: 30, fontWeight: '700', color: colors.text },
  allDone: { fontSize: 16, fontWeight: '700', color: colors.success, textAlign: 'center' },
  why: { backgroundColor: colors.sky, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  whyTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  small: { fontSize: 12, color: colors.textMuted },
});
