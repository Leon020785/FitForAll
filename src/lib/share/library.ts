/**
 * "Mine planer": trænerens tidligere trænings- og kostplaner, så de kan genbruges og deles igen.
 * Gemmes kun på telefonen.
 */
import { getValue, setValue } from '../db';
import type { MealPlan } from '../meal-plan/types';
import { parsePlan, type TrainingPlan } from '../training/plan';

export interface SavedPlan<T> {
  id: string;
  name: string;
  savedAt: string;
  /** Klientens navn, hvis planen blev lavet til en bestemt klient. */
  forClient?: string;
  /** Favoritter vises øverst og slettes aldrig automatisk. */
  favorite?: boolean;
  plan: T;
}

export interface PlanLibrary {
  training: SavedPlan<TrainingPlan>[];
  meal: SavedPlan<MealPlan>[];
}

const KEY = 'plan_library';
const MAX = 30;
const EMPTY: PlanLibrary = { training: [], meal: [] };

/** Favoritter først (stabil rækkefølge), og kun ikke-favoritter tæller mod loftet. */
function arrange<T extends SavedPlan<unknown>>(list: T[]): T[] {
  const fav = list.filter((s) => s.favorite);
  const rest = list.filter((s) => !s.favorite).slice(0, Math.max(0, MAX - fav.length));
  return [...fav, ...rest];
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Sammenligner planer uden tidsstempler, så samme plan ikke gemmes to gange. */
function sameContent(a: unknown, b: unknown): boolean {
  const strip = (x: unknown) => JSON.stringify(x, (k, v) => (k === 'createdAt' ? undefined : v));
  return strip(a) === strip(b);
}

export function parseLibrary(raw: string | null): PlanLibrary {
  if (!raw) return EMPTY;
  try {
    const o = JSON.parse(raw) as Partial<PlanLibrary>;
    return {
      training: (Array.isArray(o.training) ? o.training : [])
        .map((s) => ({ ...s, plan: parsePlan(s.plan) }))
        .filter((s): s is SavedPlan<TrainingPlan> => !!s.plan && typeof s.id === 'string'),
      meal: (Array.isArray(o.meal) ? o.meal : []).filter(
        (s): s is SavedPlan<MealPlan> => !!s?.plan && Array.isArray(s.plan.meals) && typeof s.id === 'string',
      ),
    };
  } catch {
    return EMPTY;
  }
}

/** Lægger en plan forrest. Findes den allerede (samme indhold), flyttes den bare op. Returnerer id. */
export function addToLibrary<K extends keyof PlanLibrary>(
  lib: PlanLibrary,
  kind: K,
  plan: PlanLibrary[K][number]['plan'],
  name: string,
  today: string,
  forClient?: string,
): { lib: PlanLibrary; id: string } {
  const list = lib[kind] as SavedPlan<unknown>[];
  const existing = list.find((s) => sameContent(s.plan, plan));
  const item: SavedPlan<unknown> = existing
    ? { ...existing, savedAt: today, ...(forClient ? { forClient } : {}) }
    : { id: newId(), name: name.slice(0, 60), savedAt: today, ...(forClient ? { forClient } : {}), plan };
  const next = arrange([item, ...list.filter((s) => s.id !== item.id)]);
  return { lib: { ...lib, [kind]: next }, id: item.id };
}

/** Retter en gemt plan (beholder id og favorit) og flytter den op. */
export function updateInLibrary<K extends keyof PlanLibrary>(
  lib: PlanLibrary,
  kind: K,
  id: string,
  plan: PlanLibrary[K][number]['plan'],
  name: string,
  today: string,
): PlanLibrary {
  const list = lib[kind] as SavedPlan<unknown>[];
  const old = list.find((s) => s.id === id);
  if (!old) return lib;
  const item = { ...old, name: name.slice(0, 60) || old.name, savedAt: today, plan };
  return { ...lib, [kind]: arrange([item, ...list.filter((s) => s.id !== id)]) };
}

export function toggleFavorite(lib: PlanLibrary, kind: keyof PlanLibrary, id: string): PlanLibrary {
  const list = (lib[kind] as SavedPlan<unknown>[]).map((s) => (s.id === id ? { ...s, favorite: !s.favorite } : s));
  const changed = list.find((s) => s.id === id);
  if (!changed) return lib;
  // Planen lander lige mellem favoritterne og de andre: sidst blandt favoritter, eller øverst blandt de andre.
  const others = list.filter((s) => s.id !== id);
  return { ...lib, [kind]: [...others.filter((s) => s.favorite), changed, ...others.filter((s) => !s.favorite)] };
}

export function removeFromLibrary(lib: PlanLibrary, kind: keyof PlanLibrary, id: string): PlanLibrary {
  return { ...lib, [kind]: (lib[kind] as SavedPlan<unknown>[]).filter((s) => s.id !== id) };
}

export async function loadLibrary(): Promise<PlanLibrary> {
  return parseLibrary(await getValue(KEY).catch(() => null));
}

export async function saveLibrary(lib: PlanLibrary): Promise<void> {
  await setValue(KEY, JSON.stringify(lib));
}

/** Gemmer en plan i biblioteket og returnerer dens id. */
export async function updateStoredPlan<K extends keyof PlanLibrary>(
  kind: K,
  id: string,
  plan: PlanLibrary[K][number]['plan'],
  name: string,
  today: string,
): Promise<void> {
  await saveLibrary(updateInLibrary(await loadLibrary(), kind, id, plan, name, today));
}

export async function storeInLibrary<K extends keyof PlanLibrary>(
  kind: K,
  plan: PlanLibrary[K][number]['plan'],
  name: string,
  today: string,
  forClient?: string,
): Promise<string> {
  const { lib, id } = addToLibrary(await loadLibrary(), kind, plan, name, today, forClient);
  await saveLibrary(lib);
  return id;
}
