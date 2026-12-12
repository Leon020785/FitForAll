import { Link } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Text as SvgText } from 'react-native-svg';

import { EventEditor } from '@/components/EventEditor';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { addEvent, removeEvent, useEvents } from '@/hooks/useEvents';
import { tr } from '@/i18n';
import { getValue, setValue } from '@/lib/db';
import { requestReminderSync } from '@/lib/reminders/scheduler';
import { todayKey } from '@/lib/food-log/food-log';
import { DEFAULT_GOAL, parseGoal } from '@/lib/goals';
import { monthGrid, monthRange } from '@/lib/training/calendar';
import { estimateMinutes, type PlanDay } from '@/lib/training/plan';
import { dayFill, parseWeekdays, plannedSessions } from '@/lib/training/schedule';
import type { WorkoutEntry } from '@/lib/training/training';
import { eventsOn, type CalendarEvent } from '@/lib/events';

const DAYS_KEY = 'training_days_v1';
const CELL = 40;

/**
 * Kalender: en ring pr. dag, der fyldes efter minutters aktivitet (alle sportsgrene),
 * og en stiplet ring på de dage, hvor næste pas er planlagt. Tryk på en dag for detaljer.
 */
export function ActivityCalendar({ next }: { next: PlanDay | null }) {
  const t = tr.calendar;
  const { plan, loadRange, revision } = useTraining();
  const today = todayKey();
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [entries, setEntries] = useState<WorkoutEntry[]>([]);
  const [weekdays, setWeekdays] = useState<number[]>([]);
  const [weekTarget, setWeekTarget] = useState(DEFAULT_GOAL.target);
  const [selected, setSelected] = useState(today);
  const [editDays, setEditDays] = useState(false);
  const [adding, setAdding] = useState(false);
  const events = useEvents();
  const eventDates = useMemo(() => new Set(events.map((e) => e.date)), [events]);

  useEffect(() => {
    getValue(DAYS_KEY)
      .then((raw) => {
        const days = parseWeekdays(raw);
        setWeekdays(days);
        if (days.length === 0) setEditDays(true);
      })
      .catch(() => undefined);
    getValue('weekly_goal')
      .then((raw) => {
        const g = parseGoal(raw);
        if (g?.kind === 'all') setWeekTarget(g.target);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    const { from, to } = monthRange(year, month);
    loadRange(from, to).then(setEntries).catch(() => undefined);
  }, [year, month, loadRange, revision]);

  const byDate = useMemo(() => {
    const map = new Map<string, WorkoutEntry[]>();
    for (const e of entries) map.set(e.date, [...(map.get(e.date) ?? []), e]);
    return map;
  }, [entries]);

  const planned = useMemo(() => {
    if (!plan || !next) return new Map<string, PlanDay>();
    const { to } = monthRange(year, month);
    const start = plan.days.findIndex((d) => d.id === next.id);
    const doneToday = (byDate.get(today) ?? []).some((e) => e.planDayId);
    return plannedSessions(today, to, weekdays, plan.days, Math.max(0, start), doneToday);
  }, [plan, next, weekdays, year, month, today, byDate]);

  const dailyGoal = weekTarget / Math.max(3, weekdays.length);

  const toggleDay = (d: number) => {
    const nextDays = weekdays.includes(d) ? weekdays.filter((x) => x !== d) : [...weekdays, d].sort();
    setWeekdays(nextDays);
    setValue(DAYS_KEY, JSON.stringify(nextDays)).then(requestReminderSync).catch(() => undefined);
  };
  const shift = (delta: number) => {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };

  const monthName = new Date(year, month, 1).toLocaleDateString(tr.calendar.locale, { month: 'long', year: 'numeric' });
  const done = byDate.get(selected) ?? [];
  const plannedDay = planned.get(selected);
  const dayEvents = eventsOn(events, selected);
  const confirmRemove = (e: CalendarEvent) =>
    Alert.alert(tr.events.removeTitle(e.title), undefined, [
      { text: tr.events.cancel, style: 'cancel' },
      { text: tr.events.yes, style: 'destructive', onPress: () => removeEvent(e.id) },
    ]);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Pressable onPress={() => shift(-1)} accessibilityRole="button" accessibilityLabel={t.prev} style={styles.nav}>
          <Text style={styles.navText}>‹</Text>
        </Pressable>
        <Text style={styles.month} accessibilityRole="header">
          {monthName.charAt(0).toUpperCase() + monthName.slice(1)}
        </Text>
        <Pressable onPress={() => shift(1)} accessibilityRole="button" accessibilityLabel={t.next} style={styles.nav}>
          <Text style={styles.navText}>›</Text>
        </Pressable>
      </View>

      <View style={styles.row}>
        {tr.history.weekdays.map((d, i) => (
          <Text key={i} style={styles.wd}>
            {d}
          </Text>
        ))}
      </View>
      {monthGrid(year, month).map((week, wi) => (
        <View key={wi} style={styles.row}>
          {week.map((cell, ci) => {
            if (!cell) return <View key={ci} style={styles.cell} />;
            const minutes = (byDate.get(cell.date) ?? []).reduce((s, e) => s + e.minutes, 0);
            const fill = dayFill(minutes, dailyGoal);
            const isPlanned = planned.has(cell.date) && minutes === 0;
            const isToday = cell.date === today;
            const isSel = cell.date === selected;
            const r = 15;
            const circ = 2 * Math.PI * r;
            return (
              <Pressable
                key={ci}
                onPress={() => {
                  setSelected(cell.date);
                  setAdding(false);
                }}
                accessibilityRole="button"
                accessibilityState={{ selected: isSel }}
                accessibilityLabel={`${cell.day}. ${minutes > 0 ? t.minutesA11y(minutes) : isPlanned ? t.plannedA11y(planned.get(cell.date)!.name) : ''}`}
                style={styles.cell}
              >
                <Svg width={CELL} height={CELL} viewBox="0 0 40 40">
                  {fill >= 1 ? (
                    <Circle cx={20} cy={20} r={r} fill={colors.accent} />
                  ) : fill > 0 ? (
                    <>
                      <Circle cx={20} cy={20} r={r} stroke={colors.lavender} strokeWidth={3.5} fill="none" />
                      <Circle
                        cx={20}
                        cy={20}
                        r={r}
                        stroke={colors.accent}
                        strokeWidth={3.5}
                        fill="none"
                        strokeLinecap="round"
                        strokeDasharray={`${fill * circ} ${circ}`}
                        transform="rotate(-90 20 20)"
                      />
                    </>
                  ) : isPlanned ? (
                    <Circle cx={20} cy={20} r={r} stroke={colors.ringStart} strokeWidth={2} strokeDasharray="3 3" fill="none" />
                  ) : null}
                  {(isToday || isSel) && (
                    <Circle cx={20} cy={20} r={r + 3} stroke={isSel ? colors.accentDark : colors.text} strokeWidth={1.5} fill="none" />
                  )}
                  {eventDates.has(cell.date) && <Circle cx={20} cy={38} r={2.6} fill={colors.burn} />}
                  <SvgText x={20} y={24.5} fontSize={12} fontFamily={fonts.bold} textAnchor="middle" fill={fill >= 1 ? '#FFFFFF' : colors.text}>
                    {cell.day}
                  </SvgText>
                </Svg>
              </Pressable>
            );
          })}
        </View>
      ))}

      <View style={styles.legend} importantForAccessibility="no-hide-descendants">
        <Legend kind="full" label={t.legendDone} />
        <Legend kind="part" label={t.legendPart} />
        <Legend kind="planned" label={t.legendPlanned} />
        <Legend kind="event" label={tr.events.title} />
      </View>

      <View style={styles.detail}>
        <Text style={styles.detailTitle}>{t.dayTitle(selected)}</Text>
        {done.map((e) => (
          <Text key={e.id} style={styles.detailText}>
            {e.name} · {e.minutes} min
          </Text>
        ))}
        {done.length === 0 && plannedDay && (
          <>
            <Text style={styles.detailText}>
              {t.planned}: {plannedDay.name} · {t.about(estimateMinutes(plannedDay))}
            </Text>
            {selected === today && (
              <Link href={{ pathname: '/workout', params: { day: plannedDay.id } }} style={styles.startLink}>
                {t.start}
              </Link>
            )}
          </>
        )}
        {done.length === 0 && !plannedDay && dayEvents.length === 0 && (
          <Text style={styles.detailText}>{selected > today ? t.free : t.rest}</Text>
        )}
        {dayEvents.map((e) => (
          <View key={e.id} style={styles.eventRow}>
            <View style={styles.eventDot} />
            <View style={styles.flex}>
              <Text style={styles.eventTitle}>
                {e.time ?? tr.events.allDay} · {e.title}
              </Text>
              {e.from !== 'me' && <Text style={styles.eventFrom}>{tr.events.from[e.from]}</Text>}
            </View>
            <Pressable onPress={() => confirmRemove(e)} accessibilityRole="button" accessibilityLabel={tr.events.remove(e.title)} style={styles.eventRemove}>
              <Icon name="close" size={16} color={colors.textMuted} />
            </Pressable>
          </View>
        ))}
        {!adding && (
          <Pressable onPress={() => setAdding(true)} accessibilityRole="button">
            <Text style={styles.startLink}>{tr.events.add}</Text>
          </Pressable>
        )}
      </View>
      {adding && (
        <EventEditor
          key={selected}
          date={selected}
          onCancel={() => setAdding(false)}
          onSave={async (e) => {
            await addEvent(e);
            setSelected(e.date);
            setAdding(false);
          }}
        />
      )}

      <Pressable onPress={() => setEditDays((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: editDays }}>
        <Text style={styles.link}>{weekdays.length === 0 ? t.pickDays : t.myDays}</Text>
      </Pressable>
      {editDays && (
        <View style={styles.daysRow}>
          {t.weekdaysShort.map((d, i) => {
            const on = weekdays.includes(i);
            return (
              <Pressable
                key={i}
                onPress={() => toggleDay(i)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on }}
                accessibilityLabel={t.weekdaysLong[i]}
                style={[styles.dayPill, on && styles.dayPillOn]}
              >
                <Text style={[styles.dayPillText, on && styles.dayPillTextOn]}>{d}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

function Legend({ kind, label }: { kind: 'full' | 'part' | 'planned' | 'event'; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View
        style={[
          styles.legendDot,
          kind === 'full' && { backgroundColor: colors.accent },
          kind === 'part' && { borderWidth: 2, borderColor: colors.accent },
          kind === 'planned' && { borderWidth: 2, borderColor: colors.ringStart, borderStyle: 'dashed' },
          kind === 'event' && { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.burn },
        ]}
      />
      <Text style={styles.legendText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
  nav: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  navText: { fontSize: 26, color: colors.accentDark },
  month: { fontSize: 17, fontWeight: '700' },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  wd: { width: CELL, textAlign: 'center', fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  cell: { width: CELL, height: CELL + 4, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: 14, marginTop: 6 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendText: { fontSize: 12, color: colors.textMuted },
  detail: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: 12, gap: 4, marginTop: 6 },
  detailTitle: { fontSize: 14, fontWeight: '700' },
  detailText: { fontSize: 14, color: colors.text },
  startLink: { fontSize: 14, fontWeight: '700', color: colors.accentDark, paddingVertical: 6 },
  link: { fontSize: 14, fontWeight: '600', color: colors.accentDark, paddingVertical: 8 },
  flex: { flex: 1 },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  eventDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.burn },
  eventTitle: { fontSize: 14, fontWeight: '600', color: colors.text },
  eventFrom: { fontSize: 12, color: colors.textMuted },
  eventRemove: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  daysRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  dayPill: { flex: 1, minHeight: 44, borderRadius: 12, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center' },
  dayPillOn: { backgroundColor: colors.accent },
  dayPillText: { fontSize: 14, fontWeight: '700', color: colors.accentDark },
  dayPillTextOn: { color: '#FFFFFF' },
});
