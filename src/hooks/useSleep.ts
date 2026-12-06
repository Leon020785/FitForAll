import { useEffect, useState } from 'react';

import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { clampSleep, parseSleepMin, sleepKey, sleepSourceKey } from '@/lib/sleep';

export type SleepSource = 'manual' | 'health';

/** Nattens søvn (minutter), gemt på den dag man vågner. null = ikke skrevet endnu. */
let state: { day: string; minutes: number | null; source: SleepSource } = { day: '', minutes: null, source: 'manual' };
const listeners = new Set<(s: typeof state) => void>();

function publish(next: typeof state) {
  state = next;
  listeners.forEach((l) => l(state));
}

export async function getSleepToday(): Promise<number | null> {
  const day = todayKey();
  if (state.day !== day) {
    const [raw, src] = await Promise.all([
      getValue(sleepKey(day)).catch(() => null),
      getValue(sleepSourceKey(day)).catch(() => null),
    ]);
    publish({ day, minutes: parseSleepMin(raw), source: src === 'health' ? 'health' : 'manual' });
  }
  return state.minutes;
}

export async function saveSleep(minutes: number | null, source: SleepSource = 'manual'): Promise<void> {
  await getSleepToday();
  const value = minutes === null ? null : clampSleep(minutes);
  publish({ day: state.day, minutes: value, source });
  await setValue(sleepKey(state.day), value === null ? null : String(value)).catch(() => {});
  await setValue(sleepSourceKey(state.day), source === 'health' ? 'health' : null).catch(() => {});
}

/** Til coachen: kun søvn, brugeren selv har skrevet. Søvn fra Apple Sundhed sendes aldrig til AI'en. */
export async function getSleepForCoach(): Promise<number | null> {
  const minutes = await getSleepToday();
  return state.source === 'health' ? null : minutes;
}

export function resetSleep() {
  publish({ day: '', minutes: null, source: 'manual' });
}

export function useSleepSource(): SleepSource {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s.source;
}

export function useSleep(): number | null {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    getSleepToday();
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s.day === todayKey() ? s.minutes : null;
}
