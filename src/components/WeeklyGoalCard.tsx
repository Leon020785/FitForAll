import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { useRecords } from '@/hooks/useRecords';
import { tr } from '@/i18n';
import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { getNumberLocale } from '@/lib/format';
import { useProfile } from '@/context/ProfileContext';
import { isMinor, parseAge } from '@/lib/age';
import { DEFAULT_GOAL, DEFAULT_GOAL_YOUTH, GOAL_PRESETS, lastWeeks, parseGoal, totalsByWeek, weekStart, type GoalKind, type WeeklyGoal } from '@/lib/goals';
import { addDays } from '@/lib/training/calendar';
import type { WorkoutEntry } from '@/lib/training/training';
import { Icon } from '@/components/ui/Icon';

const KEY = 'weekly_goal';
const KINDS: GoalKind[] = ['all', 'run', 'ride', 'walk'];
const WEEKS = 8;

const fmt = (n: number) => new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 }).format(n);

/** "Ugemål": fremdrift denne uge + de sidste 8 uger. Målet kan skiftes direkte på kortet. */
export function WeeklyGoalCard() {
  const t = tr.goal;
  const { values } = useProfile();
  const youth = isMinor(parseAge(values.age));
  const fallback = youth ? DEFAULT_GOAL_YOUTH : DEFAULT_GOAL;
  const { loadRange, revision } = useTraining();
  const { activities } = useRecords();
  const [goal, setGoal] = useState<WeeklyGoal>(DEFAULT_GOAL);
  const [editing, setEditing] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [workouts, setWorkouts] = useState<WorkoutEntry[]>([]);

  const today = todayKey();
  const weeks = lastWeeks(today, WEEKS);
  const firstWeek = weeks[0];

  useEffect(() => {
    getValue(KEY)
      .then((raw) => setGoal(parseGoal(raw) ?? fallback))
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    loadRange(firstWeek, today).then(setWorkouts);
  }, [loadRange, revision, today, firstWeek]);

  const save = (next: WeeklyGoal) => {
    setGoal(next);
    setValue(KEY, JSON.stringify(next)).catch(() => undefined);
  };

  const totals = totalsByWeek(goal, { trips: activities, workouts }, weeks);
  const done = totals[totals.length - 1];
  const unit = goal.kind === 'all' ? t.units.min : t.units.km;
  const ratio = Math.min(done / goal.target, 1);
  const reached = done >= goal.target;
  const daysLeft = 6 - Math.round((Date.parse(today) - Date.parse(weekStart(today))) / 86_400_000);
  const max = Math.max(goal.target, ...totals) || 1;

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.iconTitle}>
          <Icon name="target" size={18} />
          <Text style={styles.title} accessibilityRole="header">{t.title}</Text>
        </View>
        <Pressable onPress={() => setEditing((e) => !e)} accessibilityRole="button" style={styles.link}>
          <Text style={styles.linkText}>{editing ? t.done : t.edit}</Text>
        </Pressable>
      </View>

      <Text style={styles.progressText}>{t.progress(fmt(done), fmt(goal.target), unit, t.what[goal.kind])}</Text>
      <View
        style={styles.track}
        accessible
        accessibilityRole="progressbar"
        accessibilityValue={{ min: 0, max: goal.target, now: Math.min(done, goal.target) }}
      >
        <View style={[styles.fill, { width: `${ratio * 100}%` }, reached && styles.fillDone]} />
      </View>
      <Text style={reached ? styles.reached : styles.small}>
        {reached ? t.reached : t.left(fmt(Math.max(goal.target - done, 0)), unit, Math.max(daysLeft, 0))}
      </Text>

      {editing && (
        <View style={styles.editor}>
          <Text style={styles.label}>{t.kindLabel}</Text>
          <View style={styles.chips}>
            {KINDS.map((k) => (
              <Chip
                key={k}
                label={t.kinds[k]}
                on={goal.kind === k}
                onPress={() => save({ kind: k, target: k === goal.kind ? goal.target : GOAL_PRESETS[k][2] })}
              />
            ))}
          </View>
          <Text style={styles.label}>{t.targetLabel}</Text>
          <View style={styles.chips}>
            {GOAL_PRESETS[goal.kind].map((v) => (
              <Chip key={v} label={`${v} ${unit}`} on={goal.target === v} onPress={() => save({ ...goal, target: v })} />
            ))}
          </View>
          {goal.kind === 'all' && <Text style={styles.small}>{youth ? t.whoHintYouth : t.whoHint}</Text>}
        </View>
      )}

      <Pressable onPress={() => setShowHistory((h) => !h)} accessibilityRole="button" style={styles.link}>
        <Text style={styles.linkText}>{showHistory ? t.hideHistory : t.history}</Text>
      </Pressable>
      {showHistory && (
        <View style={styles.bars} accessible accessibilityLabel={totals.map((v, i) => `${weeks[i]}: ${fmt(v)} ${unit}`).join(', ')}>
          {totals.map((v, i) => (
            <View key={weeks[i]} style={styles.barCol}>
              <Text style={styles.barValue}>{v > 0 ? fmt(v) : ''}</Text>
              <View style={styles.barArea}>
                {/* Stiplet linje = målet */}
                <View style={[styles.goalLine, { bottom: `${(goal.target / max) * 100}%` }]} />
                <View
                  style={[styles.bar, { height: `${Math.max((v / max) * 100, v > 0 ? 4 : 0)}%` }, v >= goal.target && styles.barDone]}
                />
              </View>
              <Text style={[styles.week, i === totals.length - 1 && styles.weekNow]}>{weeks[i].slice(8, 10)}/{weeks[i].slice(5, 7)}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.chip, on && styles.chipOn]}>
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  link: { minHeight: MIN_TOUCH, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  progressText: { fontSize: 18, fontWeight: '700', color: colors.text },
  track: { height: 14, borderRadius: 7, backgroundColor: colors.ringTrack, overflow: 'hidden' },
  fill: { height: 14, borderRadius: 7, backgroundColor: colors.accent },
  fillDone: { backgroundColor: colors.ringEnd },
  small: { fontSize: 13, color: colors.textMuted },
  reached: { fontSize: 14, fontWeight: '700', color: colors.text },
  editor: { gap: spacing.sm, backgroundColor: colors.lavender, borderRadius: radius.sm, padding: spacing.md },
  label: { fontSize: 13, fontWeight: '600', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: 40, paddingHorizontal: 12, borderRadius: radius.pill, backgroundColor: colors.card, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.accent },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextOn: { color: '#FFFFFF' },
  bars: { flexDirection: 'row', gap: 6, marginTop: spacing.xs },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barValue: { fontSize: 10, color: colors.textMuted, height: 14 },
  barArea: { width: '100%', height: 90, justifyContent: 'flex-end' },
  goalLine: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: colors.textMuted },
  bar: { width: '100%', borderRadius: 6, backgroundColor: colors.ringStart },
  barDone: { backgroundColor: colors.ringEnd },
  week: { fontSize: 10, color: colors.textMuted },
  weekNow: { fontWeight: '700', color: colors.text },
  iconTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
