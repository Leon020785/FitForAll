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
