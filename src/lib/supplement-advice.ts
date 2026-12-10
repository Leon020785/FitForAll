/**
 * "Gode råd om vitaminer og kosttilskud" – faste råd uden AI, med kilde.
 * Kilder: Sundhedsstyrelsen (D-vitamin), Livsmedelsverket (D-vitamin, svensk),
 * ISSN position stands (kreatin 2017, koffein 2021, næringstiming 2017, EAA 2023),
 * EFSA 2015 (sikker mængde koffein). Maden kommer først; alt er valgfrit.
 */
import type { SupplementTime } from './supplements';

export const ADVICE_IDS = ['vitaminD', 'creatine', 'preWorkout', 'carbsBefore', 'protein', 'iron'] as const;
export type AdviceId = (typeof ADVICE_IDS)[number];

export interface AdviceShape {
  id: AdviceId;
  /** Kun voksne (18+). Under 18 vises kun råd, der gælder alle. */
  adultsOnly: boolean;
  /** Forslag til listen (navn og mængde kommer fra teksterne). Mangler = ingen "Tilføj"-knap. */
  add?: { time: SupplementTime };
}

export const ADVICE: AdviceShape[] = [
  { id: 'vitaminD', adultsOnly: false, add: { time: 'morning' } },
  { id: 'creatine', adultsOnly: true, add: { time: 'midday' } },
  { id: 'preWorkout', adultsOnly: true },
  { id: 'carbsBefore', adultsOnly: false },
  { id: 'protein', adultsOnly: true, add: { time: 'midday' } },
  { id: 'iron', adultsOnly: false },
];

/** Rådene, brugeren skal se: under 18 kun dem, der gælder alle. */
export function adviceFor(minor: boolean): AdviceShape[] {
  return ADVICE.filter((a) => !minor || !a.adultsOnly);
}
