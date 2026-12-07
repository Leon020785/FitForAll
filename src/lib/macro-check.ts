/**
 * Dagens makroer i forhold til kostplanen: påmindelse, når man er over,
 * og "Tilpas resten af dagen", hvor AI'en kun laver de måltider om, der ikke er spist.
 */
import type { MealOption, MealPlan } from './meal-plan/types';
import type { Macro, MacroGrams } from './macros';

export interface DayTotals extends MacroGrams {
  kcal: number;
}

const chosen = (plan: MealPlan, selected: readonly number[], i: number): MealOption =>
  plan.meals[i].options[selected[i] ?? 0] ?? plan.meals[i].options[0];

/** Hvad dagens plan giver i alt med de valgte retter. */
export function planTotals(plan: MealPlan, selected: readonly number[]): DayTotals {
  return plan.meals.reduce<DayTotals>(
    (t, _m, i) => {
      const o = chosen(plan, selected, i);
      return { kcal: t.kcal + o.kcal, proteinG: t.proteinG + o.proteinG, carbsG: t.carbsG + o.carbsG, fatG: t.fatG + o.fatG };
    },
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );
}

export interface MacroOver {
  macro: Macro;
  eatenG: number;
  planG: number;
}

/**
 * Makroer, hvor man har spist mere end hele dagens plan:
 * mindst 10 % og mindst 10 g over, så små udsving ikke giver beskeder.
 */
export function macrosOver(eaten: MacroGrams, plan: MacroGrams): MacroOver[] {
  const list: [Macro, number, number][] = [
    ['protein', eaten.proteinG, plan.proteinG],
    ['carbs', eaten.carbsG, plan.carbsG],
    ['fat', eaten.fatG, plan.fatG],
  ];
  return list
    .filter(([, e, p]) => p > 0 && e > p * 1.1 && e - p >= 10)
    .map(([macro, e, p]) => ({ macro, eatenG: Math.round(e), planG: Math.round(p) }));
}

/** Instruktion til kostplan-chatten: lav kun de resterende måltider om. */
export function buildAdjustDayInstruction(
  plan: MealPlan,
  selected: readonly number[],
  eatenFlags: readonly boolean[],
  eaten: DayTotals,
): string {
  const goal = planTotals(plan, selected);
  const lines = plan.meals.map((m, i) => {
    const o = chosen(plan, selected, i);
    return `${i + 1}. ${m.slot}${m.time ? ` ${m.time}` : ''}: ${o.name} (${o.kcal} kcal, P ${o.proteinG} g, K ${o.carbsG} g, F ${o.fatG} g)${eatenFlags[i] ? ' – SPIST' : ''}`;
  });
  return [
    '',
    'BRUGEREN VIL TILPASSE RESTEN AF DAGEN.',
    `Dagens mål ifølge planen: ${goal.kcal} kcal, protein ${goal.proteinG} g, kulhydrat ${goal.carbsG} g, fedt ${goal.fatG} g.`,
    `Brugeren har indtil nu spist i alt (alt i "Spist i dag"): ${eaten.kcal} kcal, protein ${Math.round(eaten.proteinG)} g, kulhydrat ${Math.round(eaten.carbsG)} g, fedt ${Math.round(eaten.fatG)} g.`,
    'Planen lige nu:',
    ...lines,
    `Lav KUN de måltider om, der ikke er markeret SPIST, så dagens samlede kcal, protein, kulhydrat og fedt kommer så tæt på målet som muligt. Er noget allerede over, så sæt det ned i resten af dagen.`,
    `Returnér HELE planen med præcis ${plan.meals.length} måltider i samme rækkefølge og med samme slot. Spiste måltider må gerne stå uændret – appen beholder dem alligevel.`,
    'Forklar kort i "reply", hvad du har ændret og hvorfor (fx "mindre fedt i aftensmaden").',
  ].join('\n');
}

/**
 * Sætter AI'ens nye plan sammen med det, der er spist: spiste måltider beholdes
 * præcis som den ret, der blev spist (eneste valgmulighed). null = antal måltider passer ikke.
 */
export function mergeAdjustedPlan(
  old: MealPlan,
  selected: readonly number[],
  eatenFlags: readonly boolean[],
  next: MealPlan,
): MealPlan | null {
  if (next.meals.length !== old.meals.length) return null;
  return {
    targetKcal: old.targetKcal,
    meals: old.meals.map((m, i) => (eatenFlags[i] ? { ...m, options: [chosen(old, selected, i)] } : next.meals[i])),
  };
}
