import { useEffect, useState } from 'react';

import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { clampSleep, parseSleepMin, sleepKey } from '@/lib/sleep';

/** Nattens søvn (minutter), gemt på den dag man vågner. null = ikke skrevet endnu. */
let state: { day: string; minutes: number | null } = { day: '', minutes: null };
const listeners = new Set<(s: typeof state) => void>();

function publish(next: typeof state) {
  state = next;
  listeners.forEach((l) => l(state));
}

export async function getSleepToday(): Promise<number | null> {
  const day = todayKey();
  if (state.day !== day) {
    publish({ day, minutes: parseSleepMin(await getValue(sleepKey(day)).catch(() => null)) });
  }
  return state.minutes;
}

export async function saveSleep(minutes: number | null): Promise<void> {
  await getSleepToday();
  const value = minutes === null ? null : clampSleep(minutes);
  publish({ day: state.day, minutes: value });
  await setValue(sleepKey(state.day), value === null ? null : String(value)).catch(() => {});
}

export function resetSleep() {
  publish({ day: '', minutes: null });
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
