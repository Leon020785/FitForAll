import { useEffect, useState } from 'react';

import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import {
  makeSupplement,
  newOnly,
  parseSupplements,
  parseTaken,
  SUPPLEMENTS_AI_KEY,
  SUPPLEMENTS_KEY,
  takenKey,
  toggleTaken,
  type Supplement,
  type SupplementInput,
  type SupplementSource,
  type SupplementTime,
} from '@/lib/supplements';

/** Mine vitaminer: listen, hvad der er taget i dag, og om coachen må se listen. */
interface State {
  loaded: boolean;
  day: string;
  list: Supplement[];
  taken: string[];
  shareWithAi: boolean;
}

let state: State = { loaded: false, day: '', list: [], taken: [], shareWithAi: false };
const listeners = new Set<(s: State) => void>();

function publish(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l(state));
}

export async function loadSupplements(): Promise<State> {
  const day = todayKey();
  if (!state.loaded) {
    const [list, ai] = await Promise.all([getValue(SUPPLEMENTS_KEY).catch(() => null), getValue(SUPPLEMENTS_AI_KEY).catch(() => null)]);
    publish({ loaded: true, list: parseSupplements(list), shareWithAi: ai === '1' });
  }
  if (state.day !== day) {
    publish({ day, taken: parseTaken(await getValue(takenKey(day)).catch(() => null)) });
  }
  return state;
}

const saveList = (list: Supplement[]) => setValue(SUPPLEMENTS_KEY, JSON.stringify(list)).catch(() => {});
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export async function addSupplement(input: { name: string; amount: string; time: SupplementTime; from?: SupplementSource }): Promise<boolean> {
  await loadSupplements();
  const s = makeSupplement(input, newId());
  if (!s) return false;
  const list = [...state.list, s];
  publish({ list });
  await saveList(list);
  return true;
}

/** Flere på én gang (fx fra en træner). Navne, der allerede står på listen, springes over. Giver antal tilføjede. */
export async function addSupplements(inputs: SupplementInput[], from: SupplementSource): Promise<number> {
  await loadSupplements();
  const fresh = newOnly(state.list, inputs)
    .map((x) => makeSupplement({ ...x, from }, newId()))
    .filter((x): x is Supplement => x !== null);
  if (fresh.length === 0) return 0;
  const list = [...state.list, ...fresh];
  publish({ list });
  await saveList(list);
  return fresh.length;
}

export async function removeSupplement(id: string): Promise<void> {
  await loadSupplements();
  const list = state.list.filter((s) => s.id !== id);
  const taken = state.taken.filter((x) => x !== id);
  publish({ list, taken });
  await saveList(list);
  await setValue(takenKey(state.day), JSON.stringify(taken)).catch(() => {});
}

export async function toggleSupplement(id: string): Promise<void> {
  await loadSupplements();
  const taken = toggleTaken(state.taken, id);
  publish({ taken });
  await setValue(takenKey(state.day), JSON.stringify(taken)).catch(() => {});
}

export async function setShareSupplementsWithAi(on: boolean): Promise<void> {
  publish({ shareWithAi: on });
  await setValue(SUPPLEMENTS_AI_KEY, on ? '1' : null).catch(() => {});
}

export function resetSupplements() {
  publish({ loaded: false, day: '', list: [], taken: [], shareWithAi: false });
}

export function useSupplements(): State {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    loadSupplements();
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s.day === todayKey() ? s : { ...s, taken: [] };
}
