/**
 * "Din vej i gang": en personlig guide på I dag.
 * Brugeren vælger et mål og får 3 skridt, der passer til målet og alderen.
 * Et skridt krydses af af sig selv, når appen kan se, at det er gjort.
 */
import { ADULT_AGE, AI_MIN_AGE } from './age';

export const GUIDE_GOALS = ['fit', 'strong', 'endurance', 'food', 'lose'] as const;
export type GuideGoal = (typeof GUIDE_GOALS)[number];

export const GUIDE_STEPS = ['profile', 'sport', 'weekGoal', 'trainingPlan', 'firstWorkout', 'trip', 'ai', 'mealPlan', 'foodLog'] as const;
export type GuideStep = (typeof GUIDE_STEPS)[number];

/** Det, appen ved om brugeren lige nu. */
export interface GuideSignals {
  /** Alder fra profilen. null = profilen er ikke udfyldt. */
  ageYears: number | null;
  profileOk: boolean;
  hasSport: boolean;
  hasWeekGoal: boolean;
  hasTrainingPlan: boolean;
  hasWorkout: boolean;
  hasTrip: boolean;
  hasAi: boolean;
  hasMealPlan: boolean;
  hasFoodToday: boolean;
}

/** Kandidater pr. mål i prioriteret rækkefølge. De første 3, der kan bruges, vises. */
const CANDIDATES: Record<GuideGoal, GuideStep[]> = {
  fit: ['profile', 'weekGoal', 'firstWorkout', 'trainingPlan'],
  strong: ['profile', 'trainingPlan', 'firstWorkout', 'weekGoal'],
  endurance: ['sport', 'weekGoal', 'trip', 'profile'],
  food: ['profile', 'ai', 'mealPlan', 'foodLog', 'firstWorkout'],
  lose: ['profile', 'ai', 'mealPlan', 'weekGoal', 'foodLog'],
};

const STEPS_SHOWN = 3;

/** Under 18 vises "Tabe mig" ikke (ingen vægttab for børn og unge, se lib/age.ts). */
export function goalsFor(ageYears: number | null): GuideGoal[] {
  return GUIDE_GOALS.filter((g) => g !== 'lose' || (ageYears !== null && ageYears >= ADULT_AGE));
}

/** Kan skridtet bruges af denne bruger? AI og AI-kostplan kræver mindst 15 år. */
export function stepAvailable(step: GuideStep, ageYears: number | null): boolean {
  if (step === 'ai' || step === 'mealPlan') return ageYears === null || ageYears >= AI_MIN_AGE;
  return true;
}

export function stepDone(step: GuideStep, s: GuideSignals): boolean {
  switch (step) {
    case 'profile':
      return s.profileOk;
    case 'sport':
      return s.hasSport;
    case 'weekGoal':
      return s.hasWeekGoal;
    case 'trainingPlan':
      return s.hasTrainingPlan;
    case 'firstWorkout':
      return s.hasWorkout;
    case 'trip':
      return s.hasTrip;
    case 'ai':
      return s.hasAi;
    case 'mealPlan':
      return s.hasMealPlan;
    case 'foodLog':
      return s.hasFoodToday;
  }
}

/** De 3 skridt for målet, med om de er klaret. */
export function guideSteps(goal: GuideGoal, s: GuideSignals): { step: GuideStep; done: boolean }[] {
  return CANDIDATES[goal]
    .filter((step) => stepAvailable(step, s.ageYears))
    .slice(0, STEPS_SHOWN)
    .map((step) => ({ step, done: stepDone(step, s) }));
}

export const isGuideGoal = (x: unknown): x is GuideGoal => (GUIDE_GOALS as readonly unknown[]).includes(x);

/** Gemt valg. Ugyldige data giver intet mål (så vælger brugeren igen). */
export interface GuideState {
  goal: GuideGoal | null;
  hidden: boolean;
}

export function parseGuideState(raw: string | null): GuideState {
  if (!raw) return { goal: null, hidden: false };
  try {
    const o = JSON.parse(raw) as Partial<GuideState>;
    return { goal: isGuideGoal(o.goal) ? o.goal : null, hidden: o.hidden === true };
  } catch {
    return { goal: null, hidden: false };
  }
}
