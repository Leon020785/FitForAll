/**
 * Træningsdage og planlagte pas til kalenderen.
 * Brugeren vælger sine ugedage (0 = mandag … 6 = søndag); passene i planen fordeles på tur.
 */
import { addDays } from './calendar';

export function parseWeekdays(raw: string | null): number[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return [];
    return [...new Set(v.filter((d): d is number => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  } catch {
    return [];
  }
}

export function weekdayOf(date: string): number {
  const [y, m, d] = date.split('-').map(Number);
  return (new Date(y, m - 1, d).getDay() + 6) % 7;
}

/**
 * Planlagte pas fra og med `from` til og med `to` på de valgte ugedage.
 * Starter med passet ved `startIndex` (det næste i planen) og går rundt.
 * Er dagens pas allerede taget (doneToday), starter fordelingen i morgen.
 */
export function plannedSessions<T>(
  from: string,
  to: string,
  weekdays: readonly number[],
  days: readonly T[],
  startIndex: number,
  doneToday = false,
): Map<string, T> {
  const out = new Map<string, T>();
  if (weekdays.length === 0 || days.length === 0) return out;
  let i = startIndex;
  for (let d = doneToday ? addDays(from, 1) : from; d <= to; d = addDays(d, 1)) {
    if (!weekdays.includes(weekdayOf(d))) continue;
    out.set(d, days[((i % days.length) + days.length) % days.length]);
    i++;
  }
  return out;
}

/** Hvor fyldt dagens ring er: minutter i forhold til et dagsmål (fx ugemål / antal træningsdage). */
export function dayFill(minutes: number, dailyGoal: number): number {
  if (minutes <= 0) return 0;
  return Math.min(1, minutes / Math.max(1, dailyGoal));
}
