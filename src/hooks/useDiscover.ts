import { useEffect, useState } from 'react';

import { getValue, setValue } from '@/lib/db';
import { parseDone, type FeatureId } from '@/lib/discover';

/**
 * Fælles tilstand for "Opdag appen": hvilke funktioner brugeren har prøvet,
 * og om kortet er skjult. Gemmes på telefonen (kv-tabellen).
 */
const DONE_KEY = 'discover_done';
const HIDDEN_KEY = 'discover_hidden';

interface DiscoverState {
  loaded: boolean;
  done: FeatureId[];
  hidden: boolean;
}

let state: DiscoverState = { loaded: false, done: [], hidden: false };
let loading: Promise<void> | null = null;
const listeners = new Set<(s: DiscoverState) => void>();

function publish(next: Partial<DiscoverState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l(state));
}

function load(): Promise<void> {
  if (!loading) {
    loading = Promise.all([getValue(DONE_KEY), getValue(HIDDEN_KEY)])
      .then(([done, hidden]) => publish({ loaded: true, done: parseDone(done), hidden: hidden === '1' }))
      .catch(() => publish({ loaded: true }));
  }
  return loading;
}

/** Kaldes, når brugeren har prøvet en funktion – så foreslås den ikke igen. */
export async function markFeatureUsed(id: FeatureId): Promise<void> {
  await load();
  if (state.done.includes(id)) return;
  const done = [...state.done, id];
  publish({ done });
  await setValue(DONE_KEY, JSON.stringify(done)).catch(() => {});
}

export async function setDiscoverHidden(hidden: boolean): Promise<void> {
  publish({ hidden });
  await setValue(HIDDEN_KEY, hidden ? '1' : null).catch(() => {});
}

/** Efter "Slet alle mine data". */
export function resetDiscover() {
  loading = null;
  publish({ loaded: false, done: [], hidden: false });
}

export function useDiscover(): DiscoverState {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    setS(state);
    load();
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}

/** Til skærme: markér funktionen som prøvet, når skærmen åbnes. */
export function useMarkFeature(id: FeatureId | null) {
  useEffect(() => {
    if (id) markFeatureUsed(id);
  }, [id]);
}
