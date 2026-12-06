import { useFoodLog } from '@/context/FoodLogContext';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { dayOffsetHours } from '@/lib/eating-times';
import { slotPart } from '@/lib/food-log/food-log';

/**
 * Kobler kostplanen til "Spist i dag": når et måltid krydses af,
 * logges den valgte ret; fortrydes det, fjernes linjen igen.
 */
export function useMealEating() {
  const { plan, selected, eaten, setEaten } = useMealPlan();
  const { entries, addItems, removeEntry } = useFoodLog();
  const { eatingTimes } = useProfile();

  // En linje, brugeren selv har slettet i "Spist i dag", tæller ikke længere som spist.
  const isEaten = (mealIndex: number): boolean => {
    const id = eaten[mealIndex];
    return id !== null && id !== undefined && entries.some((e) => e.id === id);
  };

  const toggle = (mealIndex: number) => {
    if (!plan) return;
    const id = eaten[mealIndex];
    if (isEaten(mealIndex) && id) {
      removeEntry(id);
      setEaten(mealIndex, null);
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
      slotPart(meal.slot, meal.time, dayOffsetHours(eatingTimes)),
    );
    setEaten(mealIndex, newId);
  };

  return { isEaten, toggle };
}
