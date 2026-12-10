import { isFoodAllowed, type DietPreferences, type FoodTag } from '../diet';
import { MEAL_SLOTS, type Meal, type MealOption, type MealPlan, type MealSlot } from './types';

const VALID_TAGS: FoodTag[] = ['meat', 'fish', 'dairy', 'egg', 'honey', 'plant', 'highCarb'];

export class MealPlanParseError extends Error {}

/** Finder JSON i AI-svaret, også hvis det er pakket ind i tekst eller ```json-blokke. */
export function extractJson(text: string): unknown {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start === -1 || end <= start) throw new MealPlanParseError('Ingen JSON i svaret');
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new MealPlanParseError('Ugyldig JSON');
  }
}

const num = (v: unknown): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
const strings = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : [];

function parseOption(raw: unknown): MealOption | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const kcal = num(o.kcal);
  if (typeof o.name !== 'string' || o.name.trim() === '' || kcal === null || kcal === 0) return null;
  return {
    name: o.name.trim(),
    kcal: Math.round(kcal),
    proteinG: Math.round(num(o.proteinG) ?? 0),
    carbsG: Math.round(num(o.carbsG) ?? 0),
    fatG: Math.round(num(o.fatG) ?? 0),
    ingredients: strings(o.ingredients),
    tags: strings(o.tags).filter((t): t is FoodTag => (VALID_TAGS as string[]).includes(t)),
  };
}

export interface ParsedPlan {
  plan: MealPlan;
  /** Antal retter, vi selv har fjernet, fordi de stred mod kostform eller fravalg. */
  removedOptions: number;
}

/**
 * Validerer AI'ens kostplan. Vi stoler aldrig blindt på AI'en: ugyldige retter droppes,
 * og alt filtreres gennem isFoodAllowed (US-07), så fravalgt mad aldrig vises.
 */
export function parseMealPlan(text: string, targetKcal: number, prefs: DietPreferences): ParsedPlan {
  const json = extractJson(text) as { meals?: unknown };
  if (!Array.isArray(json.meals)) throw new MealPlanParseError('Mangler "meals"');

  let removedOptions = 0;
  const meals: Meal[] = [];

  for (const rawMeal of json.meals) {
    if (typeof rawMeal !== 'object' || rawMeal === null) continue;
    const m = rawMeal as Record<string, unknown>;
    if (!MEAL_SLOTS.includes(m.slot as MealSlot)) continue;

    const parsed = (Array.isArray(m.options) ? m.options : [])
      .map(parseOption)
      .filter((o): o is MealOption => o !== null);
    const allowed = parsed.filter((o) => isFoodAllowed(o, prefs));
    removedOptions += parsed.length - allowed.length;

    if (allowed.length > 0) {
      meals.push({
        slot: m.slot as MealSlot,
        time: typeof m.time === 'string' ? m.time : undefined,
        ...(typeof m.title === 'string' && m.title.trim() ? { title: m.title.trim().slice(0, 30) } : {}),
        options: allowed,
      });
    }
  }

  if (meals.length === 0) throw new MealPlanParseError('Ingen gyldige måltider');
  meals.sort((a, b) => MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot));
  return { plan: { targetKcal, meals }, removedOptions };
}

/** Summen af de valgte retter. selected[i] er indekset på den valgte ret i måltid i. */
export function sumSelected(plan: MealPlan, selected: number[]) {
  return plan.meals.reduce(
    (sum, meal, i) => {
      const o = meal.options[selected[i] ?? 0] ?? meal.options[0];
      return {
        kcal: sum.kcal + o.kcal,
        proteinG: sum.proteinG + o.proteinG,
        carbsG: sum.carbsG + o.carbsG,
        fatG: sum.fatG + o.fatG,
      };
    },
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );
}
