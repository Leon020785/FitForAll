import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { MealPlan } from '@/lib/meal-plan/types';

interface MealPlanValue {
  plan: MealPlan | null;
  /** selected[i] = indeks på den valgte ret i måltid i. */
  selected: number[];
  setPlan: (plan: MealPlan | null) => void;
  select: (mealIndex: number, optionIndex: number) => void;
  /** eaten[i] = id på linjen i "Spist i dag", hvis måltid i er krydset af som spist. */
  eaten: (string | null)[];
  setEaten: (mealIndex: number, entryId: string | null) => void;
}

const MealPlanContext = createContext<MealPlanValue | null>(null);

/** Holder dagens kostplan i hukommelsen. Gemmes i Supabase senere. */
export function MealPlanProvider({ children }: { children: ReactNode }) {
  const [plan, setPlanState] = useState<MealPlan | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [eaten, setEatenState] = useState<(string | null)[]>([]);

  const value = useMemo<MealPlanValue>(
    () => ({
      plan,
      selected,
      setPlan: (p) => {
        setPlanState(p);
        setSelected(p ? p.meals.map(() => 0) : []);
        setEatenState(p ? p.meals.map(() => null) : []);
      },
      select: (mealIndex, optionIndex) =>
        setSelected((prev) => prev.map((v, i) => (i === mealIndex ? optionIndex : v))),
      eaten,
      setEaten: (mealIndex, entryId) => setEatenState((prev) => prev.map((v, i) => (i === mealIndex ? entryId : v))),
    }),
    [plan, selected, eaten],
  );
  return <MealPlanContext.Provider value={value}>{children}</MealPlanContext.Provider>;
}

export function useMealPlan(): MealPlanValue {
  const value = useContext(MealPlanContext);
  if (!value) throw new Error('useMealPlan skal bruges inde i MealPlanProvider');
  return value;
}
