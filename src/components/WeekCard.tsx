import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, radius, shadow, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { todayKey } from '@/lib/food-log/food-log';
import { addDays } from '@/lib/training/calendar';
import type { WorkoutEntry } from '@/lib/training/training';

const t = tr.home;

/** Mandag i denne uge som "YYYY-MM-DD". */
function weekStart(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  const weekday = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return addDays(today, -weekday);
}

/** Ugens træning som søjler (minutter pr. dag). */
export function WeekCard() {
  const { plan, loadRange, revision } = useTraining();
  const today = todayKey();
  const monday = weekStart(today);
  const [week, setWeek] = useState<WorkoutEntry[]>([]);
  useEffect(() => {
    loadRange(monday, addDays(monday, 6)).then(setWeek);
  }, [monday, revision, loadRange]);
  return <WeekBars monday={monday} today={today} week={week} planned={plan?.daysPerWeek ?? null} />;
}

function WeekBars({ monday, today, week, planned }: { monday: string; today: string; week: WorkoutEntry[]; planned: number | null }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const minutes = days.map((d) => week.filter((e) => e.date === d).reduce((s, e) => s + e.minutes, 0));
  const max = Math.max(45, ...minutes);
  const total = minutes.reduce((a, b) => a + b, 0);
  const done = week.filter((e) => e.planDayId !== null).length;
  return (
    <View style={styles.card} accessible accessibilityLabel={`${t.yourWeek}: ${planned ? t.weekSessions(done, planned) : t.weekMinutes(total)}`}>
      <View style={styles.sectionRow}>
        <Text style={styles.cardTitleLeft}>{t.yourWeek}</Text>
        <Text style={styles.count}>{planned ? t.weekSessions(done, planned) : t.weekMinutes(total)}</Text>
      </View>
      <View style={styles.bars}>
        {minutes.map((m, i) => (
          <View key={days[i]} style={styles.barCol}>
            <View style={styles.barArea}>
              <View
                style={[
                  styles.bar,
                  { height: `${Math.max(m / max, 0.12) * 100}%` },
                  m > 0 ? styles.barOn : days[i] === today ? styles.barToday : styles.barOff,
                ]}
              />
            </View>
            <Text style={[styles.weekday, days[i] === today && styles.weekdayToday]}>{tr.history.weekdays[i]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm, ...shadow },
  count: { fontSize: 14, fontWeight: '700', color: colors.accentDark },
  cardTitleLeft: { fontSize: 16, fontWeight: '700' },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  // Søjlerne har deres eget felt, så de aldrig vokser op over overskriften ("0 af 6 pas").
  bars: { flexDirection: 'row', gap: 6, marginTop: spacing.xs },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barArea: { width: '100%', height: 64, justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 8 },
  barOn: { backgroundColor: colors.ringStart },
  barOff: { backgroundColor: colors.ringTrack },
  barToday: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#B9BEC4' },
  weekday: { fontSize: 11, color: colors.textMuted },
  weekdayToday: { fontWeight: '700', color: colors.text },
});
