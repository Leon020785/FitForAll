import { ADULT_AGE } from './age';

/**
 * Energiberegninger for FitForAll (issue #4).
 *
 * Rene funktioner: de regner kun på input og har ingen sideeffekter,
 * så de virker offline og uden AI (NFK-07) og er nemme at teste.
 */

/** Biologisk køn – formlen har en konstant pr. køn. */
export type Sex = 'male' | 'female';

/** De 5 aktivitetsniveauer, brugeren kan vælge ved opstart. */
export type ActivityLevel =
  | 'sedentary' // stillesiddende
  | 'light' // let aktiv
  | 'moderate' // moderat aktiv
  | 'active' // aktiv
  | 'veryActive'; // meget aktiv

/**
 * Aktivitetsfaktorer, som hvileforbrændingen ganges med.
 * Record<ActivityLevel, number> sikrer, at alle 5 niveauer er med.
 */
export const ACTIVITY_FACTORS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  veryActive: 1.9,
};

/** Det, der skal til for at beregne hvileforbrændingen. */
export interface BodyInput {
  sex: Sex;
  weightKg: number;
  heightCm: number;
  ageYears: number;
}

/**
 * Hvileforbrænding (BMR) i kcal/dag – Mifflin-St Jeor (1990):
 *   mand:   10 × vægt + 6,25 × højde − 5 × alder + 5
 *   kvinde: 10 × vægt + 6,25 × højde − 5 × alder − 161
 */
export function calculateBmr({ sex, weightKg, heightCm, ageYears }: BodyInput): number {
  if (weightKg <= 0 || heightCm <= 0 || ageYears <= 0) {
    throw new Error('Vægt, højde og alder skal være større end 0');
  }
  const sexConstant = sex === 'male' ? 5 : -161;
  return 10 * weightKg + 6.25 * heightCm - 5 * ageYears + sexConstant;
}

/**
 * Ligevægtsindtag (TDEE) i kcal/dag = hvileforbrænding × aktivitetsfaktor.
 * Afrunding sker først, når tallet vises for brugeren.
 */
export function calculateTdee(body: BodyInput, activity: ActivityLevel): number {
  return calculateBmr(body) * ACTIVITY_FACTORS[activity];
}

/**
 * Dagens energimål – kun for voksne. Formlen (Mifflin-St Jeor) er lavet til voksne, og kaloriemål
 * til børn og unge kan skabe et usundt forhold til mad. Under 18: null (appen viser intet mål).
 */
export function energyTarget(body: BodyInput, activity: ActivityLevel): number | null {
  if (body.ageYears < ADULT_AGE) return null;
  return calculateTdee(body, activity);
}
