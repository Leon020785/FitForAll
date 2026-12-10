import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { getValue, setValue } from '@/lib/db';
import { requestReminderSync } from '@/lib/reminders/scheduler';
import { todayKey } from '@/lib/food-log/food-log';
import { tr } from '@/i18n';
import { storeInLibrary } from '@/lib/share/library';
import { emptyLinks, parseLinks, type MealLinks } from '@/lib/meal-plan/linking';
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
  /** Koblinger til "Spist i dag": spist som planlagt, spist noget andet, ekstra. Gælder i dag. */
  links: MealLinks;
  setLinks: (fn: (prev: MealLinks) => MealLinks) => void;
}

const MealPlanContext = createContext<MealPlanValue | null>(null);

/** Dagens kostplan og valgte retter. Gemmes på telefonen, så den er der efter genstart. */
export function MealPlanProvider({ children }: { children: ReactNode }) {
  const [plan, setPlanState] = useState<MealPlan | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [links, setLinksState] = useState<MealLinks>(emptyLinks(0));
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    getValue(KEY)
      .then((raw) => {
        if (!raw) return;
        const o = JSON.parse(raw) as { plan: MealPlan; selected: number[]; links?: unknown; day?: string };
        if (!o.plan || !Array.isArray(o.plan.meals)) return;
        setPlanState(o.plan);
        setSelected(o.plan.meals.map((_, i) => (Number.isInteger(o.selected?.[i]) ? o.selected[i] : 0)));
        // Koblingerne gælder kun i dag – en ny dag starter med en frisk plan.
        setLinksState(o.day === todayKey() ? parseLinks(o.links, o.plan.meals.length) : emptyLinks(o.plan.meals.length));
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    setValue(KEY, plan ? JSON.stringify({ plan, selected, links, day: todayKey() }) : null)
      .then(requestReminderSync)
      .catch(() => undefined);
  }, [loaded, plan, selected, links]);

  const value = useMemo<MealPlanValue>(
    () => ({
      plan,
      selected,
      setPlan: (p) => {
        // Den gamle kostplan gemmes under "Mine planer", så den kan genbruges eller deles senere.
        if (plan && plan !== p) storeInLibrary('meal', plan, `${tr.share.includeMeal} ${plan.targetKcal} kcal`, todayKey()).catch(() => undefined);
        setPlanState(p);
        setSelected(p ? p.meals.map(() => 0) : []);
        setLinksState(emptyLinks(p ? p.meals.length : 0));
      },
      adjustPlan: (p) => {
        setPlanState(p);
        setSelected(p.meals.map(() => 0));
        setLinksState((prev) => (prev.eaten.length === p.meals.length ? prev : emptyLinks(p.meals.length)));
      },
      select: (mealIndex, optionIndex) =>
        setSelected((prev) => prev.map((v, i) => (i === mealIndex ? optionIndex : v))),
      links,
      setLinks: (fn) => setLinksState(fn),
    }),
    [plan, selected, links],
  );
  return <MealPlanContext.Provider value={value}>{children}</MealPlanContext.Provider>;
}

export function useMealPlan(): MealPlanValue {
  const value = useContext(MealPlanContext);
  if (!value) throw new Error('useMealPlan skal bruges inde i MealPlanProvider');
  return value;
}
