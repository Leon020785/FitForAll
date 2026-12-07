import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { tr } from '@/i18n';
import { storeInLibrary } from '@/lib/share/library';
import type { MealPlan } from '@/lib/meal-plan/types';

const KEY = 'meal_plan';

interface MealPlanValue {
  plan: MealPlan | null;
  /** selected[i] = indeks på den valgte ret i måltid i. */
  selected: number[];
  setPlan: (plan: MealPlan | null) => void;
  /** "Tilpas resten af dagen": ny plan med samme måltider, hvor det spiste bevares. */
  adjustPlan: (plan: MealPlan) => void;
  select: (mealIndex: number, optionIndex: number) => void;
  /** eaten[i] = id på linjen i "Spist i dag", hvis måltid i er krydset af som spist. */
  eaten: (string | null)[];
  setEaten: (mealIndex: number, entryId: string | null) => void;
}

const MealPlanContext = createContext<MealPlanValue | null>(null);

/** Dagens kostplan og valgte retter. Gemmes på telefonen, så den er der efter genstart. */
export function MealPlanProvider({ children }: { children: ReactNode }) {
  const [plan, setPlanState] = useState<MealPlan | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [eaten, setEatenState] = useState<(string | null)[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getValue(KEY)
      .then((raw) => {
        if (!raw) return;
        const o = JSON.parse(raw) as { plan: MealPlan; selected: number[] };
        if (!o.plan || !Array.isArray(o.plan.meals)) return;
        setPlanState(o.plan);
        setSelected(o.plan.meals.map((_, i) => (Number.isInteger(o.selected?.[i]) ? o.selected[i] : 0)));
        setEatenState(o.plan.meals.map(() => null));
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    setValue(KEY, plan ? JSON.stringify({ plan, selected }) : null).catch(() => undefined);
  }, [loaded, plan, selected]);

  const value = useMemo<MealPlanValue>(
    () => ({
      plan,
      selected,
      setPlan: (p) => {
        // Den gamle kostplan gemmes under "Mine planer", så den kan genbruges eller deles senere.
        if (plan && plan !== p) storeInLibrary('meal', plan, `${tr.share.includeMeal} ${plan.targetKcal} kcal`, todayKey()).catch(() => undefined);
        setPlanState(p);
        setSelected(p ? p.meals.map(() => 0) : []);
        setEatenState(p ? p.meals.map(() => null) : []);
      },
      adjustPlan: (p) => {
        setPlanState(p);
        setSelected(p.meals.map(() => 0));
        setEatenState((prev) => (prev.length === p.meals.length ? prev : p.meals.map(() => null)));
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
