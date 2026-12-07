import { buildAdjustDayInstruction, macrosOver, mergeAdjustedPlan, planTotals } from './macro-check';
import type { MealPlan } from './meal-plan/types';

const o = (name: string, kcal: number, p: number, c: number, f: number) => ({ name, kcal, proteinG: p, carbsG: c, fatG: f, ingredients: [], tags: [] });
const plan: MealPlan = {
  targetKcal: 2000,
  meals: [
    { slot: 'breakfast', options: [o('Grød', 500, 25, 70, 10), o('Æg', 450, 30, 10, 30)] },
    { slot: 'lunch', options: [o('Rugbrød', 700, 40, 70, 25)] },
    { slot: 'dinner', options: [o('Laks', 800, 45, 60, 35)] },
  ],
};

describe('planTotals', () => {
  it('summerer de valgte retter', () => {
    expect(planTotals(plan, [1, 0, 0])).toEqual({ kcal: 1950, proteinG: 115, carbsG: 140, fatG: 90 });
  });
});

describe('macrosOver', () => {
  const goal = { proteinG: 110, carbsG: 200, fatG: 70 };
  it('melder kun klart over', () => {
    expect(macrosOver({ proteinG: 115, carbsG: 150, fatG: 90 }, goal)).toEqual([{ macro: 'fat', eatenG: 90, planG: 70 }]);
  });
  it('ikke ved små udsving', () => {
    expect(macrosOver({ proteinG: 120, carbsG: 205, fatG: 74 }, goal)).toEqual([]);
  });
});

describe('Tilpas resten af dagen', () => {
  it('instruktionen markerer spiste måltider', () => {
    const text = buildAdjustDayInstruction(plan, [0, 0, 0], [true, false, false], { kcal: 500, proteinG: 25, carbsG: 70, fatG: 10 });
    expect(text).toContain('1. breakfast: Grød');
    expect(text).toContain('– SPIST');
    expect(text).toContain('præcis 3 måltider');
  });
  it('beholder spiste måltider og tager resten fra AI', () => {
    const next: MealPlan = { targetKcal: 2000, meals: [{ slot: 'breakfast', options: [o('Ny', 1, 1, 1, 1)] }, { slot: 'lunch', options: [o('Salat', 500, 40, 30, 15)] }, { slot: 'dinner', options: [o('Kylling', 600, 50, 50, 15)] }] };
    const merged = mergeAdjustedPlan(plan, [1, 0, 0], [true, false, false], next);
    expect(merged?.meals[0].options).toEqual([o('Æg', 450, 30, 10, 30)]);
    expect(merged?.meals[1].options[0].name).toBe('Salat');
  });
  it('afviser forkert antal måltider', () => {
    expect(mergeAdjustedPlan(plan, [0, 0, 0], [true, false, false], { targetKcal: 2000, meals: [] })).toBeNull();
  });
});
