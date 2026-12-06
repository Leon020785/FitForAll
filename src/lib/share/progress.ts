/**
 * Udvikling mellem to rapporter fra samme klient: hvad er blevet bedre, dårligere eller uændret.
 * Rapporter kan dække forskellige perioder, så mængder (minutter, kcal, træninger) regnes pr. uge.
 */
import type { ClientReport } from './report';

export type Direction = 'better' | 'worse' | 'same' | 'neutral';

export const PROGRESS_KEYS = [
  'sessions',
  'minutes',
  'activeDays',
  'kcal',
  'distance',
  'pace',
  'strength',
  'goal',
  'foodKcal',
  'protein',
  'weight',
] as const;
export type ProgressKey = (typeof PROGRESS_KEYS)[number];

export interface ProgressRow {
  key: ProgressKey;
  before: number;
  after: number;
  /** Ændring i procent (afrundet). */
  changePct: number;
  direction: Direction;
  /** Til styrke: den øvelse, der er gået mest frem. */
  detail?: { exercise: string; kg: number };
}

const perWeek = (v: number, days: number) => (v * 7) / Math.max(days, 1);
const round1 = (n: number) => Math.round(n * 10) / 10;

function row(key: ProgressKey, before: number, after: number, higherIsBetter: boolean | null, sameWithinPct = 5): ProgressRow {
  const changePct = before === 0 ? (after === 0 ? 0 : 100) : Math.round(((after - before) / Math.abs(before)) * 100);
  let direction: Direction = 'same';
  if (Math.abs(changePct) > sameWithinPct) {
    if (higherIsBetter === null) direction = 'neutral';
    else direction = (after > before) === higherIsBetter ? 'better' : 'worse';
  }
  return { key, before: round1(before), after: round1(after), changePct, direction };
}

/** Træningsmængde pr. uge (fra aktivitet, ellers fra træningslisten). */
function volume(r: ClientReport) {
  if (r.activity) return { sessions: r.activity.sessions, minutes: r.activity.minutes, kcal: r.activity.kcal, activeDays: r.activity.activeDays };
  if (r.training) {
    const w = r.training.workouts;
    return {
      sessions: w.length,
      minutes: w.reduce((s, x) => s + x.minutes, 0),
      kcal: w.reduce((s, x) => s + (x.kcal ?? 0), 0),
      activeDays: new Set(w.map((x) => x.date)).size,
    };
  }
  return null;
}

/** Tungeste kg pr. øvelse i rapporten. */
function maxKgByExercise(r: ClientReport): Map<string, number> {
  const map = new Map<string, number>();
  for (const w of r.training?.workouts ?? [])
    for (const e of w.exercises ?? []) {
      const best = Math.max(0, ...e.sets.map(([, kg]) => kg));
      const key = e.name.trim().toLowerCase();
      if (best > 0) map.set(key, Math.max(map.get(key) ?? 0, best));
    }
  return map;
}

/** Gennemsnitligt løbe-/gå-tempo (sek/km) og distance pr. uge fra GPS-ture. */
function trips(r: ClientReport) {
  const list = r.trips?.list ?? [];
  if (list.length === 0) return null;
  const onFoot = list.filter((t) => t.kind !== 'ride' && t.distanceM > 0 && t.movingSec > 0);
  const dist = onFoot.reduce((s, t) => s + t.distanceM, 0);
  const sec = onFoot.reduce((s, t) => s + t.movingSec, 0);
  return {
    kmPerWeek: perWeek(list.reduce((s, t) => s + t.distanceM, 0) / 1000, r.days),
    pace: dist > 0 ? sec / (dist / 1000) : null,
  };
}

/** Sammenligner den nyeste rapport (after) med en tidligere (before). Kun det, der findes i begge. */
export function compareReports(before: ClientReport, after: ClientReport): ProgressRow[] {
  const rows: ProgressRow[] = [];

  const vb = volume(before);
  const va = volume(after);
  if (vb && va) {
    rows.push(row('sessions', perWeek(vb.sessions, before.days), perWeek(va.sessions, after.days), true));
    rows.push(row('minutes', perWeek(vb.minutes, before.days), perWeek(va.minutes, after.days), true));
    rows.push(row('activeDays', perWeek(vb.activeDays, before.days), perWeek(va.activeDays, after.days), true));
    rows.push(row('kcal', perWeek(vb.kcal, before.days), perWeek(va.kcal, after.days), true));
  }

  const tb = trips(before);
  const ta = trips(after);
  if (tb && ta) {
    rows.push(row('distance', tb.kmPerWeek, ta.kmPerWeek, true));
    // Lavere tempo (sek/km) = hurtigere = bedre. 2 % er en mærkbar forskel.
    if (tb.pace && ta.pace) rows.push(row('pace', tb.pace, ta.pace, false, 2));
  }

  const sb = maxKgByExercise(before);
  const sa = maxKgByExercise(after);
  const shared = [...sa.keys()].filter((k) => sb.has(k));
  if (shared.length > 0) {
    const sumB = shared.reduce((s, k) => s + sb.get(k)!, 0);
    const sumA = shared.reduce((s, k) => s + sa.get(k)!, 0);
    const best = shared
      .map((k) => ({ k, diff: sa.get(k)! - sb.get(k)! }))
      .sort((a, b) => b.diff - a.diff)[0];
    const r = row('strength', sumB, sumA, true, 1);
    if (best.diff > 0) r.detail = { exercise: best.k, kg: round1(best.diff) };
    rows.push(r);
  }

  if (before.goal && after.goal && before.goal.target > 0 && after.goal.target > 0) {
    rows.push(row('goal', (before.goal.done / before.goal.target) * 100, (after.goal.done / after.goal.target) * 100, true));
  }

  const fb = before.food?.perDay ?? [];
  const fa = after.food?.perDay ?? [];
  if (fb.length > 0 && fa.length > 0) {
    const avg = (list: typeof fb, k: 'kcal' | 'proteinG') => list.reduce((s, d) => s + d[k], 0) / list.length;
    // Om flere eller færre kcal er bedre afhænger af målet – det vurderer træneren.
    rows.push(row('foodKcal', avg(fb, 'kcal'), avg(fa, 'kcal'), null));
    rows.push(row('protein', avg(fb, 'proteinG'), avg(fa, 'proteinG'), true));
  }

  if (before.body && after.body) rows.push(row('weight', before.body.weightKg, after.body.weightKg, null, 1));

  return rows;
}
