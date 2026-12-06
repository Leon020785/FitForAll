/**
 * Søvn: hvor længe man har sovet i nat, og om det er inden for anbefalingen.
 * Børn 6–12 år: 9–12 t, 13–17 år: 8–10 t (American Academy of Sleep Medicine, 2016).
 * Voksne: 7–9 t (samme råd som appens søvn-tip).
 */
export const DEFAULT_SLEEP_MIN = 7.5 * 60;
export const SLEEP_STEP_MIN = 15;
const MAX_SLEEP_MIN = 16 * 60;

export function sleepRangeHours(ageYears: number | null): [number, number] {
  if (ageYears !== null && ageYears <= 12) return [9, 12];
  if (ageYears !== null && ageYears < 18) return [8, 10];
  return [7, 9];
}

export type SleepStatus = 'low' | 'ok' | 'high';

export function sleepStatus(minutes: number, range: [number, number]): SleepStatus {
  if (minutes < range[0] * 60) return 'low';
  if (minutes > range[1] * 60) return 'high';
  return 'ok';
}

export const sleepKey = (day: string) => `sleep:${day}`;

/** Gemte minutter; ugyldigt eller tomt giver null (= ikke skrevet endnu). */
export function parseSleepMin(raw: string | null): number | null {
  if (raw === null || raw === '') return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 ? clampSleep(n) : null;
}

export function clampSleep(minutes: number): number {
  const rounded = Math.round(minutes / SLEEP_STEP_MIN) * SLEEP_STEP_MIN;
  return Math.min(MAX_SLEEP_MIN, Math.max(0, rounded));
}

/** 450 → { h: 7, m: 30 } */
export function splitMinutes(minutes: number): { h: number; m: number } {
  return { h: Math.floor(minutes / 60), m: minutes % 60 };
}

/* ---------- Fra Apple Sundhed ---------- */

/** HealthKit-værdier for søvn: 1 = sover (uspecificeret), 3 = kerne, 4 = dyb, 5 = REM. 0 = i seng, 2 = vågen. */
const ASLEEP_VALUES = new Set([1, 3, 4, 5]);

export interface SleepSample {
  start: number;
  end: number;
  value: number;
}

/**
 * Minutter i søvn. Overlappende målinger (fx både iPhone og Apple Watch) tælles kun én gang.
 */
export function asleepMinutes(samples: readonly SleepSample[]): number {
  const spans = samples
    .filter((s) => ASLEEP_VALUES.has(s.value) && s.end > s.start)
    .map((s) => [s.start, s.end] as [number, number])
    .sort((a, b) => a[0] - b[0]);
  let total = 0;
  let cur: [number, number] | null = null;
  for (const [a, b] of spans) {
    if (cur && a <= cur[1]) cur[1] = Math.max(cur[1], b);
    else {
      if (cur) total += cur[1] - cur[0];
      cur = [a, b];
    }
  }
  if (cur) total += cur[1] - cur[0];
  return Math.round(total / 60000);
}

/** Nattens vindue: i går kl. 18 til i dag kl. 14 (eller nu, hvis det er tidligere). */
export function sleepWindow(now: Date = new Date()): { start: Date; end: Date } {
  const start = new Date(now);
  start.setDate(start.getDate() - 1);
  start.setHours(18, 0, 0, 0);
  const end = new Date(now);
  end.setHours(14, 0, 0, 0);
  return { start, end: now < end ? now : end };
}

export const sleepSourceKey = (day: string) => `sleep_src:${day}`;
