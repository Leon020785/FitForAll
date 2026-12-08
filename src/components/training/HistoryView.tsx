import { Link } from 'expo-router';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Segmented } from '@/components/ui/Segmented';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, pastels, radius, shadow, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { todayKey } from '@/lib/food-log/food-log';
import { formatNumber } from '@/lib/format';
import { addDays, monthGrid, monthRange } from '@/lib/training/calendar';
import { buildReport } from '@/lib/training/report';
import type { WorkoutEntry } from '@/lib/training/training';
import { useMarkFeature } from '@/hooks/useDiscover';

const t = tr.history;
type Period = 'week' | 'month';

/** "Historik": månedskalender med træningsdage og en rapport for de sidste 7 eller 30 dage. */
export function HistoryView({ header }: { header: ReactNode }) {
  useMarkFeature('history');
  const { loadRange, revision, plan } = useTraining();
  const { level } = useDetailLevel();
  const today = todayKey();
  const now = new Date();

  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState(today);
  const [monthEntries, setMonthEntries] = useState<WorkoutEntry[]>([]);
  const [period, setPeriod] = useState<Period>('week');
  const [periodEntries, setPeriodEntries] = useState<WorkoutEntry[]>([]);

  useEffect(() => {
    const { from, to } = monthRange(year, month);
    loadRange(from, to).then(setMonthEntries);
  }, [year, month, revision, loadRange]);

  const periodFrom = addDays(today, period === 'week' ? -6 : -29);
  useEffect(() => {
    loadRange(periodFrom, today).then(setPeriodEntries);
  }, [periodFrom, today, revision, loadRange]);

  const byDate = useMemo(() => {
    const map = new Map<string, WorkoutEntry[]>();
    for (const e of monthEntries) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [monthEntries]);

  const report = useMemo(() => buildReport(periodEntries, plan, periodFrom, today), [periodEntries, plan, periodFrom, today]);
  const maxMinutes = Math.max(30, ...report.lastSevenDays.map((d) => d.minutes));

  const changeMonth = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const dayEntries = byDate.get(selected) ?? [];

  return (
    <Screen subtitle={tr.training.title} title={t.title}>
      {header}

      {/* Kalender */}
      <View style={styles.card}>
        <View style={styles.monthRow}>
          <Pressable onPress={() => changeMonth(-1)} accessibilityRole="button" accessibilityLabel={t.prevMonth} style={styles.arrow}>
            <Text style={styles.arrowText}>‹</Text>
          </Pressable>
          <Text style={styles.monthTitle}>
            {t.months[month]} {year}
          </Text>
          <Pressable onPress={() => changeMonth(1)} accessibilityRole="button" accessibilityLabel={t.nextMonth} style={styles.arrow}>
            <Text style={styles.arrowText}>›</Text>
          </Pressable>
        </View>
        <View style={styles.week}>
          {t.weekdays.map((d, i) => (
            <Text key={i} style={styles.weekday}>
              {d}
            </Text>
          ))}
        </View>
        {monthGrid(year, month).map((week, wi) => (
          <View key={wi} style={styles.week}>
            {week.map((cell, ci) => {
              if (!cell) return <View key={ci} style={styles.cell} />;
              const count = byDate.get(cell.date)?.length ?? 0;
              const isSelected = cell.date === selected;
              const isToday = cell.date === today;
              return (
                <Pressable
                  key={ci}
                  onPress={() => setSelected(cell.date)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  accessibilityLabel={`${cell.day}. ${t.months[month]}${count ? `, ${t.trainedOn(count)}` : ''}`}
                  style={styles.cell}
                >
                  <View style={[styles.dayCircle, count > 0 && styles.dayTrained, isSelected && styles.daySelected]}>
                    <Text style={[styles.dayText, isToday && styles.today, isSelected && styles.dayTextSelected]}>
                      {cell.day}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>

      {/* Valgt dag */}
      {dayEntries.length === 0 ? (
        <Text style={styles.muted}>{t.dayEmpty}</Text>
      ) : (
        dayEntries.map((e, i) => (
          <View key={e.id} style={[styles.entry, { backgroundColor: pastels[i % pastels.length] }]}>
            <View style={styles.entryTop}>
              <Text style={styles.entryName}>{e.name}</Text>
              <Pill label={t.minutes(e.minutes)} />
              {e.kcal !== null && <Pill label={`${formatNumber(e.kcal)} kcal`} />}
            </View>
            {e.source === 'gps' && (
              <Link href={{ pathname: '/activity', params: { id: e.id } }} asChild>
                <Pressable accessibilityRole="link" style={styles.tripLink}>
                  <Text style={styles.tripLinkText}>{tr.gps.seeTrip}</Text>
                </Pressable>
              </Link>
            )}
            {e.exercises.map((x) => (
              <Text key={x.name} style={styles.exercise}>
                • {x.name}: {x.sets.map((s) => `${s.reps}×${formatNumber(s.kg)} kg`).join(', ')}
              </Text>
            ))}
          </View>
        ))
      )}

      {/* Rapport */}
      <Text style={styles.section} accessibilityRole="header">
        {t.reportTitle}
      </Text>
      <Segmented
        options={[
          { value: 'week', label: t.periods.week },
          { value: 'month', label: t.periods.month },
        ]}
        value={period}
        onChange={setPeriod}
      />
      <View style={styles.stats}>
        <Stat label={t.workouts} value={String(report.count)} color={pastels[0]} />
        <Stat label={t.totalTime} value={t.hours(report.totalMinutes)} color={pastels[1]} />
        <Stat label={t.avgTime} value={t.minutes(report.avgMinutes)} color={pastels[2]} />
      </View>
      <View style={styles.stats}>
        <Stat label={t.burned} value={`${formatNumber(report.kcal)} kcal`} color={pastels[3 % pastels.length]} />
        {level !== 'simple' && (
          <Stat label={t.volume} value={`${formatNumber(report.volume)} kg`} color={pastels[0]} />
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>
          {report.planned !== null ? t.planDone(report.plannedDone, report.planned) : t.noPlan}
        </Text>
        {report.planned !== null && report.planned > 0 && (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.min(report.plannedDone / report.planned, 1) * 100}%` }]} />
          </View>
        )}
      </View>

      <View style={styles.card} accessible accessibilityLabel={t.minutesPerDay}>
        <Text style={styles.cardTitle}>{t.minutesPerDay}</Text>
        <View style={styles.bars}>
          {report.lastSevenDays.map((d) => {
            const [y, m, day] = d.date.split('-').map(Number);
            const weekday = t.weekdays[(new Date(y, m - 1, day).getDay() + 6) % 7];
            return (
              <View key={d.date} style={styles.barCol}>
                <Text style={styles.barValue}>{d.minutes > 0 ? d.minutes : ''}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.bar, { height: `${(d.minutes / maxMinutes) * 100}%` }]} />
                </View>
                <Text style={styles.weekday}>{weekday}</Text>
              </View>
            );
          })}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>{t.progressTitle}</Text>
        {report.progress.length === 0 ? (
          <Text style={styles.muted}>{t.noProgress}</Text>
        ) : (
          report.progress.slice(0, level === 'detailed' ? 20 : 5).map((p) => (
            <View key={p.name} style={styles.progressRow}>
              <View style={styles.flex}>
                <Text style={styles.entryName}>{p.name}</Text>
                <Text style={styles.muted}>
                  {t.progressLine(formatNumber(p.firstKg), formatNumber(p.lastKg), p.sessions)}
                </Text>
              </View>
              <Text style={[styles.diff, p.diff < 0 && styles.diffDown]}>
                {p.diff > 0 ? '+' : ''}
                {formatNumber(p.diff)} kg
              </Text>
            </View>
          ))
        )}
      </View>
    </Screen>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={[styles.stat, { backgroundColor: color }]}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  tripLink: { alignSelf: 'flex-start', minHeight: 40, justifyContent: 'center' },
  tripLinkText: { fontSize: 14, fontWeight: '600', color: colors.accentDark, textDecorationLine: 'underline' },
  flex: { flex: 1 },
  muted: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, ...shadow },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  section: { fontSize: 20, fontWeight: '700', marginTop: spacing.sm },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthTitle: { fontSize: 17, fontWeight: '700' },
  arrow: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  arrowText: { fontSize: 26, fontWeight: '600' },
  week: { flexDirection: 'row' },
  weekday: { flex: 1, textAlign: 'center', fontSize: 12, color: colors.textMuted },
  cell: { flex: 1, alignItems: 'center', paddingVertical: 2, minHeight: MIN_TOUCH },
  dayCircle: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  dayTrained: { backgroundColor: colors.mint },
  daySelected: { backgroundColor: colors.accent },
  dayText: { fontSize: 14 },
  today: { fontWeight: '700', color: colors.accentDark },
  dayTextSelected: { color: '#FFFFFF' },
  entry: { borderRadius: radius.md, padding: 14, gap: 4 },
  entryTop: { flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' },
  entryName: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  exercise: { fontSize: 14, lineHeight: 20 },
  stats: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, borderRadius: radius.sm, paddingVertical: spacing.sm, paddingHorizontal: 6, alignItems: 'center' },
  statValue: { fontSize: 16, fontWeight: '700' },
  statLabel: { fontSize: 12, color: colors.textMuted },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.ringTrack, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: colors.ringEnd },
  bars: { flexDirection: 'row', gap: 6, height: 140, alignItems: 'flex-end' },
  barCol: { flex: 1, alignItems: 'center', gap: 4, height: '100%' },
  barValue: { fontSize: 11, color: colors.textMuted, height: 14 },
  barTrack: { flex: 1, width: '70%', justifyContent: 'flex-end' },
  bar: { width: '100%', borderRadius: 6, backgroundColor: colors.ringStart, minHeight: 2 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  diff: { fontSize: 15, fontWeight: '700', color: colors.accentDark },
  diffDown: { color: colors.warn },
});
