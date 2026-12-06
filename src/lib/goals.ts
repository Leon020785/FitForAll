/**
 * Ugemål: fx "20 km løb om ugen" eller "150 minutters træning om ugen",
 * og statistik for de sidste uger. Uger starter mandag.
 */
import type { ActivityKind } from './gps/track';
import { addDays } from './training/calendar';

export type GoalKind = ActivityKind | 'all';

export interface WeeklyGoal {
  kind: GoalKind;
  /** km for løb/cykling/gåtur, minutter for "al træning". */
  target: number;
}

export const GOAL_PRESETS: Record<GoalKind, number[]> = {
  run: [5, 10, 20, 30, 50],
  ride: [20, 50, 100, 150, 200],
  walk: [5, 10, 20, 30, 50],
  all: [60, 150, 300, 420, 600],
};

/** WHO's anbefaling for voksne er mindst 150 min moderat aktivitet om ugen – et godt standardmål. */
export const DEFAULT_GOAL: WeeklyGoal = { kind: 'all', target: 150 };
/** WHO: børn og unge 5–17 år mindst 60 min om dagen i gennemsnit = 420 min om ugen. */
export const DEFAULT_GOAL_YOUTH: WeeklyGoal = { kind: 'all', target: 420 };

export function parseGoal(raw: string | null): WeeklyGoal | null {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as Partial<WeeklyGoal>;
    const kinds: GoalKind[] = ['run', 'ride', 'walk', 'all'];
    if (!kinds.includes(o.kind as GoalKind)) return null;
    if (typeof o.target !== 'number' || o.target <= 0 || o.target > 10_000) return null;
    return { kind: o.kind as GoalKind, target: Math.round(o.target) };
  } catch {
    return null;
  }
}

/** Mandag i ugen for en dato "YYYY-MM-DD". */
export function weekStart(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return addDays(date, -((new Date(y, m - 1, d).getDay() + 6) % 7));
}

/** De sidste `n` ugers mandage, ældste først (sidste = denne uge). */
export function lastWeeks(today: string, n: number): string[] {
  const current = weekStart(today);
  return Array.from({ length: n }, (_, i) => addDays(current, -7 * (n - 1 - i)));
}

export interface GoalSource {
  /** GPS-ture: dato, slags og distance. */
  trips: { date: string; kind: ActivityKind; distanceM: number }[];
  /** Al træning: dato og minutter. */
  workouts: { date: string; minutes: number }[];
}

/** Hvor meget der er nået pr. uge (km eller minutter) for de givne uger. */
export function totalsByWeek(goal: Pick<WeeklyGoal, 'kind'>, source: GoalSource, weeks: string[]): number[] {
  const sums = new Map<string, number>(weeks.map((w) => [w, 0]));
  if (goal.kind === 'all') {
    for (const w of source.workouts) {
      const key = weekStart(w.date);
      if (sums.has(key)) sums.set(key, (sums.get(key) ?? 0) + w.minutes);
    }
  } else {
    for (const t of source.trips) {
      if (t.kind !== goal.kind) continue;
      const key = weekStart(t.date);
      if (sums.has(key)) sums.set(key, (sums.get(key) ?? 0) + t.distanceM / 1000);
    }
  }
  return weeks.map((w) => Math.round((sums.get(w) ?? 0) * 10) / 10);
}
