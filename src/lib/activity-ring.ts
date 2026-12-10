/**
 * Træningsringen: dagens minutter fordelt på styrke, kondition, sport og andet,
 * fyldt mod et dagsmål – plus skridt mod et skridtmål.
 *
 * Dagsmål: WHO anbefaler voksne 150–300 min moderat aktivitet om ugen (ca. 30 min på 5 dage)
 * og børn/unge i gennemsnit 60 min om dagen.
 * Skridtmål: Paluch m.fl. 2022 (Lancet Public Health) fandt lavere dødelighed op til
 * ca. 8.000–10.000 skridt/dag under 60 år og 6.000–8.000 fra 60 år.
 */
import type { WorkoutType } from './training/training';

export const ACTIVITY_TYPES = ['strength', 'cardio', 'sport', 'other'] as const satisfies readonly WorkoutType[];

export interface ActivitySegment {
  type: WorkoutType;
  minutes: number;
  start: number;
  length: number;
}

export function dailyMinutesGoal(minor: boolean): number {
  return minor ? 60 : 30;
}

export function dailyStepGoal(ageYears: number | null): number {
  return ageYears !== null && ageYears >= 60 ? 7000 : 8000;
}

/** Minutter pr. type i dag. */
export function minutesByType(entries: { type: WorkoutType; minutes: number }[]): Record<WorkoutType, number> {
  const out: Record<WorkoutType, number> = { strength: 0, cardio: 0, sport: 0, other: 0 };
  for (const e of entries) out[e.type] = (out[e.type] ?? 0) + Math.max(0, e.minutes);
  return out;
}

const GAP = 0.012;

/** Stykkerne i ringen. Over målet fyldes hele ringen og deles efter minutterne. */
export function activitySegments(byType: Record<WorkoutType, number>, goal: number): ActivitySegment[] {
  const total = ACTIVITY_TYPES.reduce((s, t) => s + byType[t], 0);
  if (total <= 0) return [];
  const filled = Math.min(1, total / Math.max(1, goal));
  const out: ActivitySegment[] = [];
  let start = 0;
  for (const type of ACTIVITY_TYPES) {
    const minutes = byType[type];
    if (minutes <= 0) continue;
    const share = (minutes / total) * filled;
    out.push({ type, minutes, start, length: Math.max(0.002, share - Math.min(GAP, share / 3)) });
    start += share;
  }
  return out;
}
