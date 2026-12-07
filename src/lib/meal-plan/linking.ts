/**
 * Kobler "Spist i dag" sammen med kostplanen.
 * Spiser brugeren noget andet end planen, kobles det spiste til et måltid i planen ("spist noget andet"),
 * så planen viser, hvad der faktisk blev spist – og resten af dagen kan tilpasses.
 */
import { entryPart, slotPart, type FoodEntry } from '../food-log/food-log';
import type { MealPlan } from './types';

export type MealStatus = 'plan' | 'other' | 'open';

/** Hvad brugeren har koblet. Alt er id'er på linjer i "Spist i dag". */
export interface MealLinks {
  /** eaten[i] = linjen, der blev lavet ved at krydse planens ret af. */
  eaten: (string | null)[];
  /** replaced[i] = linjer, brugeren spiste i stedet for måltid i. */
  replaced: string[][];
  /** Linjer, brugeren har sagt er "ekstra" (ikke et måltid i planen). */
  extra: string[];
}

export function emptyLinks(mealCount: number): MealLinks {
  return { eaten: Array.from({ length: mealCount }, () => null), replaced: Array.from({ length: mealCount }, () => []), extra: [] };
}

const exists = (entries: readonly FoodEntry[], id: string) => entries.some((e) => e.id === id);

/** Status for måltid i. Linjer, brugeren har slettet i "Spist i dag", tæller ikke. */
export function mealStatus(i: number, links: MealLinks, entries: readonly FoodEntry[]): MealStatus {
  const own = links.eaten[i];
  if (own && exists(entries, own)) return 'plan';
  if ((links.replaced[i] ?? []).some((id) => exists(entries, id))) return 'other';
  return 'open';
}

/** Det, der blev spist i stedet for måltid i. */
export function replacedEntries(i: number, links: MealLinks, entries: readonly FoodEntry[]): FoodEntry[] {
  const ids = links.replaced[i] ?? [];
  return entries.filter((e) => ids.includes(e.id));
}

/** Linjer i "Spist i dag", som endnu ikke er koblet til planen (og ikke markeret som ekstra). */
export function unlinkedEntries(links: MealLinks, entries: readonly FoodEntry[]): FoodEntry[] {
  const used = new Set<string>([...links.eaten.filter((x): x is string => !!x), ...links.replaced.flat(), ...links.extra]);
  return entries.filter((e) => e.source !== 'plan' && !used.has(e.id));
}

/**
 * Bedste gæt på, hvilket måltid linjen hørte til: et åbent måltid på samme tid af dagen,
 * ellers det første åbne måltid. null, hvis alle måltider er spist.
 */
export function suggestMeal(
  entry: FoodEntry,
  plan: MealPlan,
  links: MealLinks,
  entries: readonly FoodEntry[],
  offsetHours = 0,
): number | null {
  const open = plan.meals.map((_, i) => i).filter((i) => mealStatus(i, links, entries) === 'open');
  if (open.length === 0) return null;
  const part = entryPart(entry, offsetHours);
  return open.find((i) => slotPart(plan.meals[i].slot, plan.meals[i].time, offsetHours) === part) ?? open[0];
}

/** Kobl en linje til måltid i (eller til "ekstra", når mealIndex er null). Fjerner tidligere koblinger af samme linje. */
export function linkEntry(links: MealLinks, entryId: string, mealIndex: number | null): MealLinks {
  const replaced = links.replaced.map((ids) => ids.filter((id) => id !== entryId));
  const extra = links.extra.filter((id) => id !== entryId);
  if (mealIndex === null) return { ...links, replaced, extra: [...extra, entryId] };
  return { ...links, replaced: replaced.map((ids, i) => (i === mealIndex ? [...ids, entryId] : ids)), extra };
}

/** Fjern "spist noget andet" fra måltid i – linjerne bliver i "Spist i dag" og regnes som ekstra. */
export function clearReplaced(links: MealLinks, mealIndex: number): MealLinks {
  const ids = links.replaced[mealIndex] ?? [];
  return { ...links, replaced: links.replaced.map((r, i) => (i === mealIndex ? [] : r)), extra: [...links.extra, ...ids] };
}

/** Læser gemte koblinger; passer de ikke til planens antal måltider, starter vi forfra. */
export function parseLinks(raw: unknown, mealCount: number): MealLinks {
  const empty = emptyLinks(mealCount);
  if (typeof raw !== 'object' || raw === null) return empty;
  const o = raw as Record<string, unknown>;
  const isStr = (v: unknown): v is string => typeof v === 'string';
  if (!Array.isArray(o.eaten) || o.eaten.length !== mealCount || !Array.isArray(o.replaced) || o.replaced.length !== mealCount) return empty;
  return {
    eaten: o.eaten.map((v) => (isStr(v) ? v : null)),
    replaced: o.replaced.map((r) => (Array.isArray(r) ? r.filter(isStr) : [])),
    extra: Array.isArray(o.extra) ? o.extra.filter(isStr) : [],
  };
}
