/**
 * Træningsrapport for en periode: hvor meget, hvor længe, hvor godt planen er fulgt,
 * og fremgang pr. øvelse (tungeste sæt første gang vs. sidste gang i perioden).
 */
import { addDays, weeksIn } from './calendar';
import type { TrainingPlan } from './plan';
import { totalVolume, type WorkoutEntry } from './training';

export interface ExerciseProgress {
  name: string;
  firstKg: number;
  lastKg: number;
  diff: number;
  sessions: number;
}

export interface TrainingReport {
  count: number;
  activeDays: number;
  totalMinutes: number;
  avgMinutes: number;
  kcal: number;
  volume: number;
  /** Antal planlagte pas i perioden ud fra planens dage pr. uge – null uden plan. */
  planned: number | null;
  plannedDone: number;
  /** Minutter pr. dag de sidste 7 dage af perioden, ældste først. */
  lastSevenDays: { date: string; minutes: number }[];
  progress: ExerciseProgress[];
}

/** entries: træninger i perioden, ældste først. */
export function buildReport(entries: WorkoutEntry[], plan: TrainingPlan | null, from: string, to: string): TrainingReport {
  const count = entries.length;
  const totalMinutes = entries.reduce((s, e) => s + e.minutes, 0);
  const activeDays = new Set(entries.map((e) => e.date)).size;

  const byDate = new Map<string, number>();
  for (const e of entries) byDate.set(e.date, (byDate.get(e.date) ?? 0) + e.minutes);
  const lastSevenDays = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(to, i - 6);
    return { date, minutes: byDate.get(date) ?? 0 };
  });

  // Fremgang: tungeste sæt pr. træning, for øvelser lavet mindst 2 gange.
  const sessions = new Map<string, { name: string; kgs: number[] }>();
  for (const e of entries) {
    for (const ex of e.exercises) {
      const maxKg = Math.max(0, ...ex.sets.map((s) => s.kg));
      if (maxKg <= 0) continue;
      const k = ex.name.trim().toLowerCase();
      const item = sessions.get(k) ?? { name: ex.name, kgs: [] };
      item.kgs.push(maxKg);
      sessions.set(k, item);
    }
  }
  const progress = [...sessions.values()]
    .filter((s) => s.kgs.length >= 2)
    .map((s) => {
      const firstKg = s.kgs[0];
      const lastKg = s.kgs[s.kgs.length - 1];
      return { name: s.name, firstKg, lastKg, diff: Math.round((lastKg - firstKg) * 10) / 10, sessions: s.kgs.length };
    })
    .sort((a, b) => b.diff - a.diff);

  return {
    count,
    activeDays,
    totalMinutes,
    avgMinutes: count === 0 ? 0 : Math.round(totalMinutes / count),
    kcal: entries.reduce((s, e) => s + (e.kcal ?? 0), 0),
    volume: Math.round(entries.reduce((s, e) => s + totalVolume(e.exercises), 0)),
    planned: plan ? Math.round(plan.daysPerWeek * weeksIn(from, to)) : null,
    plannedDone: entries.filter((e) => e.planDayId !== null).length,
    lastSevenDays,
    progress,
  };
}
