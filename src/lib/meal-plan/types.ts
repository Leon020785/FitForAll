import type { FoodTag } from '../diet';

/** Måltider i dagens rækkefølge. AI'en vælger de relevante for brugeren. */
export const MEAL_SLOTS = [
  'breakfast',
  'lunch',
  'preWorkout',
  'postWorkout',
  'snack',
  'dinner',
] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export interface MealOption {
  name: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  ingredients: string[];
  tags: FoodTag[];
}

export interface Meal {
  slot: MealSlot;
  /** Fx "07:00" – vejledende. */
  time?: string;
  /** Eget navn (fx "Måltid 2" eller "Efter arbejde"), når en træner har skrevet planen selv. */
  title?: string;
  options: MealOption[];
}

export interface MealPlan {
  targetKcal: number;
  meals: Meal[];
  /** Sat, når planen er en færdig plan uden AI (fx "classic"). */
  readyPlan?: string;
}
