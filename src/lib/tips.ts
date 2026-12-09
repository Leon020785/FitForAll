/**
 * "Bliv klogere": korte, faglige tips, der vælges ud fra brugerens mål og sport.
 * Teksterne ligger i i18n (tr.tips.items); her vælges kun hvilke der er relevante.
 */
import type { Sport } from './sports';
import type { Goal } from './training/plan';

export const TIP_IDS = [
  'muscle1', 'muscle2', 'strength1', 'strength2', 'weightloss1', 'weightloss2', 'fitness1', 'fitness2',
  'health1', 'health2', 'running', 'cycling', 'swimming', 'boxing', 'football', 'yoga', 'walking', 'crossfit',
  'padel', 'tennis', 'basketball', 'handball', 'badminton', 'volleyball', 'golf', 'dance', 'hiking',
  'food1', 'food2', 'food3',
] as const;
export type TipId = (typeof TIP_IDS)[number];

const GOAL_TIPS: Record<Goal, TipId[]> = {
  muscle: ['muscle1', 'muscle2'],
  strength: ['strength1', 'strength2'],
  weightloss: ['weightloss1', 'weightloss2'],
  fitness: ['fitness1', 'fitness2'],
  health: ['health1', 'health2'],
};

/** Tips til Træning: målets tips, så sportens, så et par generelle. Ingen dubletter. */
export function trainingTips(goal: Goal | null, sports: Sport[]): TipId[] {
  const ids: TipId[] = [];
  if (goal) ids.push(...GOAL_TIPS[goal]);
  for (const s of sports) {
    if (s === 'strength') ids.push(...GOAL_TIPS.strength);
    else ids.push(s);
  }
  ids.push('health2', 'fitness2', 'muscle1');
  return [...new Set(ids)];
}

/** Tips til Kostplan: mad-tips + målets mad-relevante tip. */
export function foodTips(goal: Goal | null): TipId[] {
  const ids: TipId[] = ['food1', 'food3', 'food2'];
  if (goal === 'muscle' || goal === 'strength') ids.unshift('muscle2');
  if (goal === 'weightloss') ids.unshift('weightloss1');
  return [...new Set(ids)];
}

/** Dagens tip: skifter hver dag, men er det samme hele dagen. */
export function tipOfDay(ids: readonly TipId[], date: Date = new Date()): number {
  if (ids.length === 0) return 0;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return day % ids.length;
}
