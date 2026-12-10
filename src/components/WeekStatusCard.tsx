import { Image } from 'expo-image';
import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CalorieRing } from '@/components/ui/CalorieRing';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { sportPhoto } from '@/constants/photos';
import { colors, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { isMinor, parseAge } from '@/lib/age';
import { getValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { formatNumber } from '@/lib/format';
import { DEFAULT_GOAL, DEFAULT_GOAL_YOUTH, parseGoal, weekStart } from '@/lib/goals';
import { weekBars, weekProgress } from '@/lib/status/week-status';
import type { WorkoutEntry } from '@/lib/training/training';

const BAR_MAX = 64;

/**
 * "Din uge" på I dag: en ring mod ugemålet og en søjle pr. dag.
 * Tæller alle sportsgrene (minutter), så padel, løb og styrke vises ens.
 */
export function WeekStatusCard() {
  const t = tr.weekStatus;
  const { values, sports } = useProfile();
  const { loadRange, revision } = useTraining();
  const youth = isMinor(parseAge(values.age));
  const today = todayKey();
  const [target, setTarget] = useState((youth ? DEFAULT_GOAL_YOUTH : DEFAULT_GOAL).target);
  const [workouts, setWorkouts] = useState<WorkoutEntry[]>([]);

  useEffect(() => {
    // Ugemålet fra Træning bruges, når det er i minutter; ellers WHO-standarden.
    getValue('weekly_goal')
      .then((raw) => {
        const goal = parseGoal(raw);
        if (goal?.kind === 'all') setTarget(goal.target);
      })
      .catch(() => undefined);
  }, []);
  useEffect(() => {
    loadRange(weekStart(today), today).then(setWorkouts).catch(() => undefined);
  }, [loadRange, revision, today]);

  const bars = weekBars(today, workouts);
  const p = weekProgress(bars, target);
  const peak = Math.max(60, ...bars.map((b) => b.minutes));
  const sport = sports.find((s) => s !== 'strength') ?? sports[0] ?? 'strength';

  return (
    <Link href="/training" asChild>
      <Pressable style={styles.card} accessibilityRole="button" accessibilityLabel={t.a11y(p.minutes, target, p.activeDays)}>
        <View style={styles.head}>
          <Image
            source={sportPhoto(sport, null).source}
            contentPosition={sportPhoto(sport, null).position}
            contentFit="cover"
            style={styles.thumb}
            accessible={false}
          />
          <View style={styles.flex}>
            <Text style={styles.title}>{t.title}</Text>
            <Text style={styles.sub}>{p.reached ? t.reached : t.days(p.activeDays)}</Text>
          </View>
          <Text style={styles.sub}>›</Text>
        </View>
        <View style={styles.row}>
          <CalorieRing
            size={112}
            progress={p.share}
            value={formatNumber(p.minutes)}
            caption={t.of(target)}
            accessibilityLabel={t.a11y(p.minutes, target, p.activeDays)}
          />
          <View style={styles.bars} importantForAccessibility="no-hide-descendants">
            {bars.map((b, i) => (
              <View key={b.date} style={styles.barCol}>
                <View style={styles.barTrack}>
                  {b.minutes > 0 ? (
                    <View style={[styles.barFill, { height: Math.max(10, (b.minutes / peak) * BAR_MAX) }]}>
                      <Icon name="check" size={10} color="#FFFFFF" />
                    </View>
                  ) : (
                    <View style={[styles.empty, b.future && styles.future]} />
                  )}
                </View>
                <Text style={[styles.day, b.today && styles.today]}>{tr.history.weekdays[i]}</Text>
              </View>
            ))}
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  thumb: { width: 44, height: 44, borderRadius: 12, backgroundColor: colors.lavender },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700' },
  sub: { fontSize: 13, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  bars: { flex: 1, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  barCol: { alignItems: 'center', gap: 6 },
  barTrack: { height: BAR_MAX, justifyContent: 'flex-end' },
  barFill: { width: 22, borderRadius: 8, backgroundColor: colors.accent, alignItems: 'center', paddingTop: 3 },
  empty: { width: 22, height: 8, borderRadius: 4, backgroundColor: colors.accentTint },
  future: { opacity: 0.5 },
  day: { fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  today: { color: colors.accentDark, fontWeight: '800' },
});
