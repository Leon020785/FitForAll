/**
 * Kostform og fravalgte fødevarer (US-07).
 * Reglerne her bruges af alle fremtidige kostplaner, så en plan aldrig
 * indeholder noget, brugeren har fravalgt.
 */

export type DietType =
  | 'omnivore' // altædende
  | 'vegetarian'
  | 'vegan'
  | 'pescetarian' // fisk, men ikke kød
  | 'carnivore' // kun animalske fødevarer
  | 'keto' // meget få kulhydrater
  | 'other';

/** Kategorier, som en fødevare eller ret kan være mærket med. */
export type FoodTag = 'meat' | 'fish' | 'dairy' | 'egg' | 'honey' | 'plant' | 'highCarb';

export const DIET_TYPES: DietType[] = [
  'omnivore',
  'vegetarian',
  'vegan',
  'pescetarian',
  'carnivore',
  'keto',
  'other',
];

/** Hvilke kategorier hver kostform udelukker. */
export const DIET_EXCLUDES: Record<DietType, FoodTag[]> = {
  omnivore: [],
  vegetarian: ['meat', 'fish'],
  vegan: ['meat', 'fish', 'dairy', 'egg', 'honey'],
  pescetarian: ['meat'],
  carnivore: ['plant'],
  keto: ['highCarb'],
  other: [],
};

export interface FoodItem {
  name: string;
  tags: FoodTag[];
  /** Ingredienser til at fange fravalg, der ikke står i navnet, fx "fisk" i en sauce. */
  ingredients?: string[];
}

export interface DietPreferences {
  diet: DietType;
  /** Fravalgt mad, skrevet af brugeren, fx "fisk", "nødder". */
  excludedFoods: string[];
}

/** Normaliserer et fravalg: små bogstaver, trimmet, tomme droppes, ingen dubletter. */
export function normalizeExclusions(items: string[]): string[] {
  const cleaned = items.map((i) => i.trim().toLowerCase()).filter((i) => i.length > 0);
  return [...new Set(cleaned)];
}

/** Er fødevaren tilladt for brugeren? Tjekker både kostform og fravalg. */
export function isFoodAllowed(food: FoodItem, prefs: DietPreferences): boolean {
  const excludedTags = DIET_EXCLUDES[prefs.diet];
  if (food.tags.some((tag) => excludedTags.includes(tag))) return false;

  const text = [food.name, ...(food.ingredients ?? [])].join(' ').toLowerCase();
  return !normalizeExclusions(prefs.excludedFoods).some((word) => text.includes(word));
}

/** Fjerner alt, der ikke er tilladt – bruges af kostplanerne. */
export function filterAllowedFoods<T extends FoodItem>(foods: T[], prefs: DietPreferences): T[] {
  return foods.filter((food) => isFoodAllowed(food, prefs));
}
