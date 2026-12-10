import { useEffect, useState } from 'react';

import { getValue, setValue } from '@/lib/db';
import { requestReminderSync } from '@/lib/reminders/scheduler';
import { todayKey } from '@/lib/food-log/food-log';
import {
  findByName,
  makeSupplement,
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

const saveList = async (list: Supplement[]) => {
  await setValue(SUPPLEMENTS_KEY, JSON.stringify(list)).catch(() => {});
  requestReminderSync();
};
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export async function addSupplement(input: { name: string; amount: string; time: SupplementTime; clock?: string | null; from?: SupplementSource }): Promise<boolean> {
  await loadSupplements();
  const s = makeSupplement(input, newId());
  if (!s) return false;
  const list = [...state.list, s];
  publish({ list });
  await saveList(list);
  return true;
}

/**
 * Tilføjer – eller opdaterer, hvis navnet allerede står på listen (mængde og tid).
 * Bruges af coachen og træneren, så de også kan ændre et vitamin.
 */
export async function upsertSupplement(
  input: { name: string; amount: string; time: SupplementTime; clock?: string | null },
  from: SupplementSource,
): Promise<'added' | 'updated' | null> {
  await loadSupplements();
  const existing = findByName(state.list, input.name);
  const s = makeSupplement({ ...input, from: existing ? existing.from : from }, existing?.id ?? newId());
  if (!s) return null;
  const list = existing ? state.list.map((x) => (x.id === existing.id ? s : x)) : [...state.list, s];
  publish({ list });
  await saveList(list);
  return existing ? 'updated' : 'added';
}

/** Flere på én gang (fx fra en træner eller "Tilføj alle"). Kendte navne opdateres. Giver antal ændrede. */
export async function addSupplements(inputs: SupplementInput[], from: SupplementSource): Promise<number> {
  let n = 0;
  for (const x of inputs) if (await upsertSupplement(x, from)) n += 1;
  return n;
}

/** Retter et bestemt vitamin (fra listen i appen). */
export async function updateSupplement(
  id: string,
  input: { name: string; amount: string; time: SupplementTime; clock?: string | null },
): Promise<boolean> {
  await loadSupplements();
  const old = state.list.find((x) => x.id === id);
  if (!old) return false;
  const s = makeSupplement({ ...input, from: old.from }, id);
  if (!s) return false;
  const list = state.list.map((x) => (x.id === id ? s : x));
  publish({ list });
  await saveList(list);
  return true;
}

/** Fjerner ud fra navnet (coachen kender ikke id'et). */
export async function removeSupplementByName(name: string): Promise<boolean> {
  await loadSupplements();
  const s = findByName(state.list, name);
  if (!s) return false;
  await removeSupplement(s.id);
  return true;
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
