/**
 * Personlige rekorder ud fra gemte GPS-ture.
 * Tider over flere km findes som de hurtigste sammenhængende hele km i turen (km-splits).
 */
import type { ActivityKind, Split } from './track';

export const RECORD_KEYS = [
  'run1k',
  'run5k',
  'run10k',
  'runLongest',
  'ride10k',
  'rideLongest',
  'walkLongest',
  'mostClimb',
] as const;
export type RecordKey = (typeof RECORD_KEYS)[number];

export interface RecordActivity {
  id: string;
  kind: ActivityKind;
  date: string;
  distanceM: number;
  climbM: number;
  splits: Split[];
}

export interface PersonalRecord {
  key: RecordKey;
  /** Sekunder for tids-rekorder, meter for distance/stigning. */
  value: number;
  unit: 'seconds' | 'meters';
  activityId: string;
  date: string;
}

/** Hurtigste tid for `n` sammenhængende hele km. null hvis turen er kortere. */
export function bestWindow(splits: Split[], n: number): number | null {
  const full = splits.filter((s) => s.meters === 1000).map((s) => s.seconds);
  if (full.length < n) return null;
  let sum = full.slice(0, n).reduce((a, b) => a + b, 0);
  let best = sum;
  for (let i = n; i < full.length; i++) {
    sum += full[i] - full[i - n];
    best = Math.min(best, sum);
  }
  return best;
}

interface Rule {
  key: RecordKey;
  kinds: ActivityKind[];
  unit: PersonalRecord['unit'];
  /** Lavere er bedre for tider, højere er bedre for distance og stigning. */
  lowerIsBetter: boolean;
  value: (a: RecordActivity) => number | null;
}

const RULES: Rule[] = [
  { key: 'run1k', kinds: ['run'], unit: 'seconds', lowerIsBetter: true, value: (a) => bestWindow(a.splits, 1) },
  { key: 'run5k', kinds: ['run'], unit: 'seconds', lowerIsBetter: true, value: (a) => bestWindow(a.splits, 5) },
  { key: 'run10k', kinds: ['run'], unit: 'seconds', lowerIsBetter: true, value: (a) => bestWindow(a.splits, 10) },
  { key: 'runLongest', kinds: ['run'], unit: 'meters', lowerIsBetter: false, value: (a) => a.distanceM },
  { key: 'ride10k', kinds: ['ride'], unit: 'seconds', lowerIsBetter: true, value: (a) => bestWindow(a.splits, 10) },
  { key: 'rideLongest', kinds: ['ride'], unit: 'meters', lowerIsBetter: false, value: (a) => a.distanceM },
  { key: 'walkLongest', kinds: ['walk'], unit: 'meters', lowerIsBetter: false, value: (a) => a.distanceM },
  {
    key: 'mostClimb',
    kinds: ['run', 'ride', 'walk'],
    unit: 'meters',
    lowerIsBetter: false,
    value: (a) => (a.climbM >= 10 ? a.climbM : null),
  },
];

/**
 * Alle rekorder. activities: ældste først – ved lige værdier beholdes den første,
 * så en rekord først er slået, når den faktisk er bedre.
 */
export function computeRecords(activities: RecordActivity[]): PersonalRecord[] {
  const result: PersonalRecord[] = [];
  for (const rule of RULES) {
    let best: PersonalRecord | null = null;
    for (const a of activities) {
      if (!rule.kinds.includes(a.kind)) continue;
      const v = rule.value(a);
      if (v === null || v <= 0) continue;
      const better = best === null || (rule.lowerIsBetter ? v < best.value : v > best.value);
      if (better) best = { key: rule.key, value: v, unit: rule.unit, activityId: a.id, date: a.date };
    }
    if (best) result.push(best);
  }
  return result;
}

/** Rekorder, som netop denne tur har sat (bedre end alle ture før den). */
export function recordsSetBy(activityId: string, activities: RecordActivity[]): PersonalRecord[] {
  const index = activities.findIndex((a) => a.id === activityId);
  if (index < 0) return [];
  const before = computeRecords(activities.slice(0, index));
  return computeRecords(activities.slice(0, index + 1)).filter(
    (r) => r.activityId === activityId && !before.some((b) => b.key === r.key && b.value === r.value),
  );
}
