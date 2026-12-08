import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, shadow, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { getValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { formatNumber, getNumberLocale } from '@/lib/format';
import { parseSleepMin, sleepKey, splitMinutes } from '@/lib/sleep';
import { addDays } from '@/lib/training/calendar';
import { sumBurned, type WorkoutEntry } from '@/lib/training/training';
import { formatLiters, parseWaterMl, waterKey } from '@/lib/water';
import { Icon } from '@/components/ui/Icon';

const t = tr.week;

/** Mandag i ugen som "YYYY-MM-DD". */
function weekStart(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const weekday = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return addDays(day, -weekday);
}

function dateLabel(day: string, opts: Intl.DateTimeFormatOptions): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(getNumberLocale(), opts);
}

/**
 * "Din uge": træningsminutter pr. dag som søjler, ugens tal, bladr mellem uger,
 * og tryk på en dag for at se træning, vand og søvn den dag.
 */
export function WeekCard() {
  const { plan, loadRange, revision } = useTraining();
  const today = todayKey();
  const [offset, setOffset] = useState(0);
  const monday = addDays(weekStart(today), offset * 7);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

  const [week, setWeek] = useState<WorkoutEntry[]>([]);
  const [water, setWater] = useState<number[]>([]);
  const [sleep, setSleep] = useState<(number | null)[]>([]);
  const [selected, setSelected] = useState<string | null>(today);

  useEffect(() => {
    let alive = true;
    const list = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
    loadRange(list[0], list[6]).then((w) => alive && setWeek(w));
    Promise.all(list.map((d) => getValue(waterKey(d)).catch(() => null))).then((r) => alive && setWater(r.map(parseWaterMl)));
    Promise.all(list.map((d) => getValue(sleepKey(d)).catch(() => null))).then((r) => alive && setSleep(r.map(parseSleepMin)));
    return () => {
      alive = false;
    };
  }, [monday, revision, loadRange]);

  const minutes = days.map((d) => week.filter((e) => e.date === d).reduce((s, e) => s + e.minutes, 0));
  const max = Math.max(45, ...minutes);
  const burned = sumBurned(week);
  const activeDays = minutes.filter((m) => m > 0).length;
  const planDone = week.filter((e) => e.planDayId !== null).length;
  const planned = plan?.daysPerWeek ?? null;

  const title = offset === 0 ? t.thisWeek : offset === -1 ? t.lastWeek : `${dateLabel(days[0], { day: 'numeric', month: 'short' })} – ${dateLabel(days[6], { day: 'numeric', month: 'short' })}`;
  const sel = selected && days.includes(selected) ? selected : null;
  const selIndex = sel ? days.indexOf(sel) : -1;
  const selEntries = sel ? week.filter((e) => e.date === sel) : [];

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Pressable onPress={() => setOffset((o) => o - 1)} accessibilityRole="button" accessibilityLabel={t.prev} style={styles.arrow}>
          <Text style={styles.arrowText}>‹</Text>
        </Pressable>
        <View style={styles.headText}>
          <Text style={styles.title} accessibilityRole="header">
            {tr.home.yourWeek}
          </Text>
          <Text style={styles.sub}>{title}</Text>
        </View>
        <Pressable
          onPress={() => setOffset((o) => Math.min(0, o + 1))}
          disabled={offset === 0}
          accessibilityRole="button"
          accessibilityLabel={t.next}
          accessibilityState={{ disabled: offset === 0 }}
          style={[styles.arrow, offset === 0 && styles.arrowOff]}
        >
          <Text style={styles.arrowText}>›</Text>
        </Pressable>
      </View>

      <View style={styles.stats}>
        <Stat value={`${formatNumber(burned.minutes)}`} unit="min" label={t.training} />
        <Stat value={planned ? `${planDone}/${planned}` : String(week.length)} label={planned ? t.planSessions : t.sessions} />
        <Stat value={formatNumber(Math.round(burned.kcal))} unit="kcal" label={t.burned} />
        <Stat value={`${activeDays}/7`} label={t.activeDays} />
      </View>

      <View style={styles.bars}>
        {minutes.map((m, i) => {
          const on = days[i] === sel;
          const isToday = days[i] === today;
          const future = days[i] > today;
          return (
            <Pressable
              key={days[i]}
              onPress={() => setSelected(on ? null : days[i])}
              disabled={future}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: future }}
              accessibilityLabel={t.dayA11y(dateLabel(days[i], { weekday: 'long' }), m)}
              style={styles.barCol}
            >
              <Text style={styles.barValue}>{m > 0 ? m : ''}</Text>
              <View style={styles.barArea}>
                <View
                  style={[
                    styles.bar,
                    { height: `${Math.max(m / max, 0.1) * 100}%` },
                    m > 0 ? styles.barOn : isToday ? styles.barToday : styles.barOff,
                    on && styles.barSelected,
                  ]}
                />
              </View>
              <Text style={[styles.weekday, (isToday || on) && styles.weekdayStrong]}>{tr.history.weekdays[i]}</Text>
            </Pressable>
          );
        })}
      </View>

      {sel ? (
        <View style={styles.detail}>
          <Text style={styles.detailTitle}>{dateLabel(sel, { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
          {selEntries.length === 0 ? (
            <Text style={styles.muted}>{t.noTraining}</Text>
          ) : (
            selEntries.map((e) => (
              <View key={e.id} style={styles.entry}>
                <Text style={styles.entryName} numberOfLines={1}>
                  {e.name}
                </Text>
                <Text style={styles.entryMeta}>
                  {e.minutes} min{e.kcal ? ` · ${formatNumber(Math.round(e.kcal))} kcal` : ''}
                </Text>
              </View>
            ))
          )}
          <View style={styles.extras}>
            <View style={styles.chipRow}>
              <Icon name="water" size={15} />
              <Text style={styles.extra}>
              {water[selIndex] ? `${formatLiters(water[selIndex], getNumberLocale())} l` : t.notLogged}
            </Text>
            </View>
            <View style={styles.chipRow}>
              <Icon name="sleep" size={15} />
              <Text style={styles.extra}>
                {sleep[selIndex] != null
                  ? tr.sleep.hm(splitMinutes(sleep[selIndex]!).h, splitMinutes(sleep[selIndex]!).m)
                  : t.notLogged}
              </Text>
            </View>
          </View>
        </View>
      ) : (
        <Text style={styles.muted}>{t.tapHint}</Text>
      )}
    </View>
  );
}

function Stat({ value, unit, label }: { value: string; unit?: string; label: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}${unit ? ` ${unit}` : ''}`}>
      <Text style={styles.statValue}>
        {value}
        {unit ? <Text style={styles.statUnit}> {unit}</Text> : null}
      </Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md, ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headText: { flex: 1, alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  sub: { fontSize: 13, color: colors.textMuted },
  arrow: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, backgroundColor: colors.background, alignItems: 'center', justifyContent: 'center' },
  arrowOff: { opacity: 0.35 },
  arrowText: { fontSize: 24, lineHeight: 26, color: colors.text },
  stats: { flexDirection: 'row', gap: 6 },
  stat: { flex: 1, backgroundColor: colors.background, borderRadius: radius.sm, paddingVertical: 8, paddingHorizontal: 4, alignItems: 'center' },
  statValue: { fontSize: 16, fontWeight: '700', color: colors.text },
  statUnit: { fontSize: 11, fontWeight: '500', color: colors.textMuted },
  statLabel: { fontSize: 11, color: colors.textMuted, textAlign: 'center' },
  bars: { flexDirection: 'row', gap: 6 },
  barCol: { flex: 1, alignItems: 'center', gap: 4 },
  barValue: { fontSize: 11, fontWeight: '600', color: colors.textMuted, height: 14 },
  barArea: { width: '100%', height: 80, justifyContent: 'flex-end', overflow: 'hidden' },
  bar: { width: '100%', borderRadius: 8 },
  barOn: { backgroundColor: colors.ringStart },
  barOff: { backgroundColor: colors.ringTrack },
  barToday: { borderWidth: 2, borderStyle: 'dashed', borderColor: colors.borderStrong },
  barSelected: { backgroundColor: colors.accentDark },
  weekday: { fontSize: 12, color: colors.textMuted },
  weekdayStrong: { fontWeight: '700', color: colors.text },
  detail: { backgroundColor: colors.background, borderRadius: radius.sm, padding: spacing.sm, gap: 6 },
  detailTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  entry: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  entryName: { flex: 1, fontSize: 14, color: colors.text },
  entryMeta: { fontSize: 13, color: colors.textMuted },
  extras: { flexDirection: 'row', gap: spacing.md, marginTop: 2 },
  extra: { fontSize: 13, color: colors.text },
  muted: { fontSize: 13, color: colors.textMuted },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
