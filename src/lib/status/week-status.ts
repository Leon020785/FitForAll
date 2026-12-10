/**
 * "Din uge" på I dag: minutter pr. dag (alle sportsgrene) mandag–søndag og
 * hvor langt man er mod ugemålet.
 */
import { weekStart } from '@/lib/goals';
import { addDays } from '@/lib/training/calendar';

export interface DayBar {
  date: string;
  minutes: number;
  today: boolean;
  future: boolean;
}

export function weekBars(today: string, workouts: { date: string; minutes: number }[]): DayBar[] {
  const monday = weekStart(today);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(monday, i);
    const minutes = workouts.filter((w) => w.date === date).reduce((sum, w) => sum + w.minutes, 0);
    return { date, minutes, today: date === today, future: date > today };
  });
}

/** Andel af målet (0–1) og om målet er nået. */
export function weekProgress(bars: DayBar[], targetMin: number): { minutes: number; share: number; reached: boolean; activeDays: number } {
  const minutes = bars.reduce((s, b) => s + b.minutes, 0);
  const share = targetMin > 0 ? Math.min(1, minutes / targetMin) : 0;
  return { minutes, share, reached: minutes >= targetMin, activeDays: bars.filter((b) => b.minutes > 0).length };
}
