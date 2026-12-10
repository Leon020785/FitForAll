/**
 * Kalorier pr. dag til ugekurven. Madloggen gemmer kun i dag, så vi gemmer
 * dagens total for hver dag (højst 60 dage) – kun tal, ingen madvarer.
 */
import { addDays } from '@/lib/training/calendar';

export type KcalHistory = Record<string, number>;

const KEEP_DAYS = 60;

export function parseKcalHistory(raw: string | null): KcalHistory {
  if (!raw) return {};
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return {};
    const out: KcalHistory = {};
    for (const [k, v] of Object.entries(data as Record<string, unknown>)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(k) && typeof v === 'number' && Number.isFinite(v) && v >= 0) out[k] = Math.round(v);
    }
    return out;
  } catch {
    return {};
  }
}

/** Sætter dagens tal og fjerner dage ældre end 60 dage. */
export function withDay(history: KcalHistory, date: string, kcal: number): KcalHistory {
  const oldest = addDays(date, -KEEP_DAYS);
  const out: KcalHistory = {};
  for (const [k, v] of Object.entries(history)) if (k > oldest && k !== date) out[k] = v;
  out[date] = Math.max(0, Math.round(kcal));
  return out;
}

/** De sidste 7 dage (ældste først). null = intet logget den dag. */
export function lastWeek(history: KcalHistory, today: string): { date: string; kcal: number | null }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    const v = history[date];
    return { date, kcal: v && v > 0 ? v : null };
  });
}
