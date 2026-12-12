import { useEffect, useState } from 'react';

import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { requestReminderSync } from '@/lib/reminders/scheduler';
import { addWater, parseWaterMl, waterKey } from '@/lib/water';

/** Dagens vand (ml), delt mellem forsiden og coachen. Gemmes pr. dag på telefonen. */
let state = { day: '', ml: 0 };
const listeners = new Set<(s: typeof state) => void>();

function publish(next: typeof state) {
  state = next;
  listeners.forEach((l) => l(state));
}

async function loadToday(): Promise<number> {
  const day = todayKey();
  if (state.day !== day) {
    const ml = parseWaterMl(await getValue(waterKey(day)).catch(() => null));
    publish({ day, ml });
  }
  return state.ml;
}

/** Til coachen: hvor meget er drukket i dag? */
export const getWaterToday = loadToday;

export async function changeWater(deltaMl: number): Promise<void> {
  await loadToday();
  const ml = addWater(state.ml, deltaMl);
  publish({ day: state.day, ml });
  await setValue(waterKey(state.day), String(ml)).catch(() => {});
  // Vand-påmindelsen i dag skal vise det rigtige antal glas.
  requestReminderSync();
}

/** Efter "Slet alle mine data". */
export function resetWater() {
  publish({ day: '', ml: 0 });
}

export function useWater(): number {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    loadToday();
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s.day === todayKey() ? s.ml : 0;
}
