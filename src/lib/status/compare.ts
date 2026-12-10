/**
 * "Sidst mod i dag": små sammenligninger, der virker for alle sportsgrene.
 * Styrke: samlet volumen (kg × gentagelser). Løb/cykel/gang: distance og tempo.
 */
import type { RecordActivity } from '@/lib/gps/records';
import type { StrengthSet } from '@/lib/training/training';

export type Trend = 'better' | 'same' | 'lower';

/** Inden for 2 % regnes som "samme" (GPS og afrunding svinger lidt). */
const SAME = 0.02;

export function trend(now: number, before: number, higherIsBetter = true): Trend {
  if (before <= 0) return now > 0 ? 'better' : 'same';
  const change = (now - before) / before;
  if (Math.abs(change) < SAME) return 'same';
  return change > 0 === higherIsBetter ? 'better' : 'lower';
}

/** Samlet arbejde i et sæt-forløb. Uden vægt (kropsvægt) tæller gentagelserne. */
export function volume(sets: StrengthSet[]): { value: number; unit: 'kg' | 'reps' } {
  const kg = sets.reduce((s, x) => s + x.kg * x.reps, 0);
  if (kg > 0) return { value: Math.round(kg), unit: 'kg' };
  return { value: sets.reduce((s, x) => s + x.reps, 0), unit: 'reps' };
}

/** Seneste tur af samme slags før denne (activities: ældste først). */
export function previousTrip(activities: RecordActivity[], id: string): RecordActivity | null {
  const i = activities.findIndex((a) => a.id === id);
  if (i <= 0) return null;
  const kind = activities[i].kind;
  for (let j = i - 1; j >= 0; j--) if (activities[j].kind === kind) return activities[j];
  return null;
}

export function movingSec(a: RecordActivity): number {
  return a.splits.reduce((s, x) => s + x.seconds, 0);
}

/** Sekunder pr. km (lavere er bedre). 0 hvis der ikke er nok data. */
export function paceOf(a: RecordActivity): number {
  const sec = movingSec(a);
  return a.distanceM > 0 && sec > 0 ? (sec * 1000) / a.distanceM : 0;
}
