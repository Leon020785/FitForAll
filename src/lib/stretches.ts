/**
 * Udstrækning efter træning: statisk udstrækning hører til nedkølingen, ikke opvarmningen.
 * Hold 10–30 s for de fleste voksne, 30–60 s for ældre; stræk til let stræk/let ubehag,
 * aldrig smerte. I alt ca. 60 s pr. muskelgruppe, ≥2–3 dage/uge (ACSM).
 */
import type { Muscle } from './exercises/library';

export const STRETCH_IDS = [
  'quads',
  'hamstrings',
  'calves',
  'hipFlexors',
  'glutes',
  'chest',
  'lats',
  'shoulders',
  'triceps',
  'lowerBack',
  'neck',
] as const;
export type StretchId = (typeof STRETCH_IDS)[number];

/** Hvilke muskler hver udstrækning rammer. */
export const STRETCH_MUSCLES: Record<StretchId, Muscle[]> = {
  quads: ['quadriceps'],
  hamstrings: ['hamstrings'],
  calves: ['calves'],
  hipFlexors: ['abductors', 'adductors', 'abdominals'],
  glutes: ['glutes'],
  chest: ['chest', 'biceps'],
  lats: ['lats', 'middle back'],
  shoulders: ['shoulders', 'traps'],
  triceps: ['triceps', 'forearms'],
  lowerBack: ['lower back'],
  neck: ['neck', 'traps'],
};

/** Efter løb, cykling og gang: ben og hofter. */
export const CARDIO_STRETCHES: StretchId[] = ['calves', 'quads', 'hamstrings', 'hipFlexors', 'glutes'];
/** Når vi ikke ved, hvad der er trænet: hele kroppen. */
export const FULL_BODY: StretchId[] = ['quads', 'hamstrings', 'hipFlexors', 'chest', 'lats', 'shoulders'];

export const MAX_STRETCHES = 6;

/** Udstrækninger til de trænede muskler – flest ramte muskler først. Tom liste giver hele kroppen. */
export function stretchesFor(trained: readonly Muscle[], cardio = false): StretchId[] {
  if (trained.length === 0) return cardio ? CARDIO_STRETCHES : FULL_BODY;
  const set = new Set(trained);
  const picked = STRETCH_IDS.map((id) => ({ id, hits: STRETCH_MUSCLES[id].filter((m) => set.has(m)).length }))
    .filter((x) => x.hits > 0)
    .sort((a, b) => b.hits - a.hits)
    .map((x) => x.id);
  // Har man løbet eller cyklet med, skal benene også med.
  const extra = cardio ? CARDIO_STRETCHES.filter((id) => !picked.includes(id)) : [];
  const list = [...picked, ...extra];
  // Under 3 udstrækninger føles tyndt – fyld op med hele kroppen.
  for (const id of FULL_BODY) if (list.length < 3 && !list.includes(id)) list.push(id);
  return list.slice(0, MAX_STRETCHES);
}

/** Sekunder pr. side: 30 for de fleste, 45 fra 65 år (ACSM: 30–60 s for ældre). */
export function holdSeconds(ageYears: number | null): number {
  return ageYears !== null && ageYears >= 65 ? 45 : 30;
}

/** Skal udstrækningen laves i begge sider? */
export const TWO_SIDED: Record<StretchId, boolean> = {
  quads: true,
  hamstrings: true,
  calves: true,
  hipFlexors: true,
  glutes: true,
  chest: false,
  lats: true,
  shoulders: true,
  triceps: true,
  lowerBack: false,
  neck: true,
};

export function parseStretchIds(raw: string | undefined): StretchId[] {
  if (!raw) return [];
  return raw
    .split(',')
    .filter((x): x is StretchId => (STRETCH_IDS as readonly string[]).includes(x))
    .slice(0, MAX_STRETCHES);
}

/* ---------- Cardio og styrke: rækkefølge ---------- */

export type CardioOrder = 'strengthFirst' | 'cardioFirst' | 'either';

/**
 * Råd om rækkefølge, når man laver både styrke og cardio samme dag.
 * Styrke/muskler: styrke først (meta-analyse, Sports Med 2018, PubMed 28917030: bedre styrke i underkroppen).
 * Løb, cykling, svømning som mål: cardio først kan være bedre. Ellers betyder rækkefølgen lidt.
 */
export function cardioOrder(goal: string, sports: readonly string[]): CardioOrder {
  if (goal === 'muscle' || goal === 'strength') return 'strengthFirst';
  if (sports.some((s) => s === 'running' || s === 'cycling' || s === 'swimming')) return 'cardioFirst';
  return 'either';
}
