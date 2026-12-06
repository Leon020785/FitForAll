/**
 * Plan fra træner til klient: træningsplan og/eller kostplan + afsender og en besked.
 * Alt valideres, når det modtages – og kostplanen tilpasses klientens kostform og fravalg.
 */
import type { DietPreferences } from '../diet';
import { parseMealPlan } from '../meal-plan/parse';
import type { MealPlan } from '../meal-plan/types';
import { parsePlan, type TrainingPlan } from '../training/plan';

export interface PlanPayload {
  from: string;
  note?: string;
  training?: TrainingPlan;
  meal?: MealPlan;
}

export interface ReceivedPlan {
  from: string;
  note: string;
  training: TrainingPlan | null;
  meal: MealPlan | null;
  /** Retter fjernet, fordi de ikke passer til modtagerens kost. */
  removedDishes: number;
}

export function buildPlanPayload(from: string, note: string, training: TrainingPlan | null, meal: MealPlan | null): PlanPayload {
  return {
    from: from.trim().slice(0, 40),
    ...(note.trim() ? { note: note.trim().slice(0, 400) } : {}),
    // createdAt sættes af modtageren, så den udelades (kortere kode).
    ...(training ? { training: { ...training, createdAt: undefined as unknown as string } } : {}),
    ...(meal ? { meal } : {}),
  };
}

/** Læser en modtaget plan. null = ingen brugbar plan i koden. */
export function readPlanPayload(data: unknown, prefs: DietPreferences, now: Date = new Date()): ReceivedPlan | null {
  if (typeof data !== 'object' || data === null) return null;
  const o = data as Record<string, unknown>;
  const training = o.training ? parsePlan(o.training, now) : null;
  let meal: MealPlan | null = null;
  let removedDishes = 0;
  if (o.meal && typeof o.meal === 'object') {
    const target = (o.meal as { targetKcal?: unknown }).targetKcal;
    if (typeof target === 'number' && target > 0) {
      try {
        const parsed = parseMealPlan(JSON.stringify(o.meal), Math.round(target), prefs);
        meal = parsed.plan;
        removedDishes = parsed.removedOptions;
      } catch {
        meal = null;
      }
    }
  }
  if (!training && !meal) return null;
  return {
    from: typeof o.from === 'string' ? o.from.slice(0, 40) : '',
    note: typeof o.note === 'string' ? o.note.slice(0, 400) : '',
    training,
    meal,
    removedDishes,
  };
}
