import { todayKey } from '../food-log/food-log';

/** Én celle i månedskalenderen. null = tom plads før den 1. eller efter den sidste. */
export type CalendarCell = { date: string; day: number } | null;

/**
 * Uger for en måned, mandag først (dansk kalender).
 * month er 0–11 som i JavaScript Date.
 */
export function monthGrid(year: number, month: number): CalendarCell[][] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  // getDay(): søndag = 0. Mandag-først: mandag = 0 … søndag = 6.
  const offset = (first.getDay() + 6) % 7;
  const cells: CalendarCell[] = Array.from({ length: offset }, () => null);
  for (let d = 1; d <= daysInMonth; d++) cells.push({ date: todayKey(new Date(year, month, d)), day: d });
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: CalendarCell[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}

export function monthRange(year: number, month: number): { from: string; to: string } {
  return { from: todayKey(new Date(year, month, 1)), to: todayKey(new Date(year, month + 1, 0)) };
}

/** Dato n dage før (negativ) eller efter (positiv) en dato. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return todayKey(new Date(y, m - 1, d + days));
}

/** Antal hele uger, en periode fylder (mindst 1). */
export function weeksIn(from: string, to: string): number {
  const [y1, m1, d1] = from.split('-').map(Number);
  const [y2, m2, d2] = to.split('-').map(Number);
  const days = Math.round((new Date(y2, m2 - 1, d2).getTime() - new Date(y1, m1 - 1, d1).getTime()) / 86400000) + 1;
  return Math.max(days / 7, 1);
}
