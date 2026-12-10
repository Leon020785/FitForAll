import { useEffect, useState } from 'react';

import { getValue, setValue } from '@/lib/db';
import { EVENTS_KEY, isDuplicate, makeEvent, parseEvents, type CalendarEvent, type EventInput, type EventSource } from '@/lib/events';

/** Egne aftaler, delt mellem kalenderen, coachen og import af trænerkoder. Gemmes på telefonen. */
let state: { loaded: boolean; list: CalendarEvent[] } = { loaded: false, list: [] };
const listeners = new Set<(s: typeof state) => void>();

function publish(list: CalendarEvent[]) {
  state = { loaded: true, list };
  listeners.forEach((l) => l(state));
}

export async function loadEvents(): Promise<CalendarEvent[]> {
  if (!state.loaded) publish(parseEvents(await getValue(EVENTS_KEY).catch(() => null)));
  return state.list;
}

const save = (list: CalendarEvent[]) => setValue(EVENTS_KEY, JSON.stringify(list)).catch(() => undefined);
const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Tilføjer en aftale. Findes den allerede (samme dato, tid og titel), sker der ingenting. */
export async function addEvent(input: EventInput, from: EventSource = 'me'): Promise<boolean> {
  await loadEvents();
  if (isDuplicate(state.list, input)) return true;
  const e = makeEvent({ ...input, from }, newId());
  if (!e) return false;
  const list = [...state.list, e];
  publish(list);
  await save(list);
  return true;
}

/** Flere på én gang (fx fra en træner). Giver antal nye. */
export async function addEvents(inputs: EventInput[], from: EventSource): Promise<number> {
  let n = 0;
  for (const x of inputs) {
    const before = state.list.length;
    if ((await addEvent(x, from)) && state.list.length > before) n += 1;
  }
  return n;
}

export async function removeEvent(id: string): Promise<void> {
  await loadEvents();
  const list = state.list.filter((e) => e.id !== id);
  publish(list);
  await save(list);
}

export function resetEvents() {
  state = { loaded: false, list: [] };
  listeners.forEach((l) => l(state));
}

export function useEvents(): CalendarEvent[] {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    loadEvents();
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s.list;
}
