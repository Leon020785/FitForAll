import { useMealPlan } from '@/context/MealPlanContext';
import { useFoodLog } from '@/context/FoodLogContext';
import { useProfile } from '@/context/ProfileContext';
import { dayOffsetHours } from '@/lib/eating-times';
import { slotPart, type FoodEntry } from '@/lib/food-log/food-log';
import {
  clearReplaced,
  linkEntry,
  mealStatus,
  replacedEntries,
  suggestMeal,
  unlinkedEntries,
  type MealStatus,
} from '@/lib/meal-plan/linking';

/**
 * Kostplan ↔ "Spist i dag":
 * - Kryds af = planens ret lægges i "Spist i dag".
 * - Spiser man noget andet, kobles det spiste til måltidet ("spist noget andet").
 */
export function useMealEating() {
  const { plan, selected, links, setLinks } = useMealPlan();
  const { entries, addItems, removeEntry } = useFoodLog();
  const { eatingTimes } = useProfile();
  const offset = dayOffsetHours(eatingTimes);

  const status = (mealIndex: number): MealStatus => mealStatus(mealIndex, links, entries);
  /** Spist – enten som planlagt eller noget andet i stedet. */
  const isEaten = (mealIndex: number): boolean => status(mealIndex) !== 'open';
  const ateInstead = (mealIndex: number): FoodEntry[] => replacedEntries(mealIndex, links, entries);

  const toggle = (mealIndex: number) => {
    if (!plan) return;
    const st = status(mealIndex);
    if (st === 'other') {
      // Fjern kun koblingen – det spiste bliver i "Spist i dag".
      setLinks((prev) => clearReplaced(prev, mealIndex));
      return;
    }
    const id = links.eaten[mealIndex];
    if (st === 'plan' && id) {
      removeEntry(id);
      setLinks((prev) => ({ ...prev, eaten: prev.eaten.map((v, i) => (i === mealIndex ? null : v)) }));
      return;
    }
    const meal = plan.meals[mealIndex];
    const option = meal.options[selected[mealIndex] ?? 0] ?? meal.options[0];
    const [newId] = addItems(
      [
        {
          name: option.name,
          amount: option.ingredients.slice(0, 3).join(' · ').slice(0, 80),
          kcal: option.kcal,
          proteinG: option.proteinG,
          carbsG: option.carbsG,
          fatG: option.fatG,
        },
      ],
      'plan',
      slotPart(meal.slot, meal.time, offset),
    );
    setLinks((prev) => ({ ...prev, eaten: prev.eaten.map((v, i) => (i === mealIndex ? newId : v)) }));
  };

  /** Det spiste, som brugeren endnu ikke har koblet til planen. */
  const unlinked = plan ? unlinkedEntries(links, entries) : [];
  const suggest = (entry: FoodEntry): number | null => (plan ? suggestMeal(entry, plan, links, entries, offset) : null);
  /** Kobl en linje til måltid i – eller til "ekstra" (null). */
  const link = (entryId: string, mealIndex: number | null) => setLinks((prev) => linkEntry(prev, entryId, mealIndex));

  return { isEaten, status, ateInstead, toggle, unlinked, suggest, link };
}
