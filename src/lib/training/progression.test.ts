import { compareSet, nextWeight, parseRepRange, suggestToday, estimate1RM, goalFromPlan, suggestForGoal, weightForReps } from './progression';

const sets = (...xs: [number, number][]) => xs.map(([kg, reps]) => ({ kg, reps }));

describe('parseRepRange', () => {
  it('læser intervaller', () => {
    expect(parseRepRange('8–10')).toEqual({ min: 8, max: 10 });
    expect(parseRepRange('6-8')).toEqual({ min: 6, max: 8 });
    expect(parseRepRange('12')).toEqual({ min: 12, max: 12 });
    expect(parseRepRange('30 sek')).toBeNull();
  });
});

describe('nextWeight', () => {
  it('går et rimeligt trin op', () => {
    expect(nextWeight(20)).toBe(22.5);
    expect(nextWeight(100)).toBe(105);
    expect(nextWeight(12)).toBe(13);
    expect(nextWeight(60)).toBe(62.5);
  });
});

describe('suggestToday', () => {
  it('alle sæt i toppen → mere vægt og ned i bunden af intervallet', () => {
    expect(suggestToday(sets([20, 10], [20, 10], [20, 10]), '8–10')).toEqual({ kind: 'addWeight', kg: 22.5, reps: 8 });
  });
  it('midt i intervallet → én gentagelse mere', () => {
    expect(suggestToday(sets([20, 9], [20, 8], [20, 8]), '8–10')).toEqual({ kind: 'addReps', kg: 20, reps: 9 });
  });
  it('under intervallet → samme vægt, gå efter bunden', () => {
    expect(suggestToday(sets([30, 6], [30, 5]), '8–10')).toEqual({ kind: 'repeat', kg: 30, reps: 8 });
  });
  it('kropsvægt → flere gentagelser', () => {
    expect(suggestToday(sets([0, 12], [0, 10]), '10–15')).toEqual({ kind: 'addRepsBodyweight', reps: 11 });
  });
  it('ingen data → intet forslag', () => {
    expect(suggestToday(undefined, '8–10')).toBeNull();
  });
  it('opvarmningssæt med lav vægt tæller ikke med', () => {
    expect(suggestToday(sets([10, 12], [40, 10], [40, 10]), '8–10')?.kind).toBe('addWeight');
  });
});

describe('compareSet', () => {
  it('bedre, samme eller lavere', () => {
    expect(compareSet({ kg: 22.5, reps: 8 }, { kg: 20, reps: 10 })).toBe('better');
    expect(compareSet({ kg: 20, reps: 11 }, { kg: 20, reps: 10 })).toBe('better');
    expect(compareSet({ kg: 20, reps: 10 }, { kg: 20, reps: 10 })).toBe('same');
    expect(compareSet({ kg: 20, reps: 8 }, { kg: 20, reps: 10 })).toBe('lower');
    expect(compareSet({ kg: 20, reps: 8 }, undefined)).toBeNull();
  });
});

describe('forslag efter mål', () => {
  const sets = (kg: number, ...reps: number[]) => reps.map((r) => ({ kg, reps: r }));
  it('uden mål: som før', () => {
    expect(suggestForGoal(sets(60, 10, 10, 10), '8-10', null)).toEqual(suggestToday(sets(60, 10, 10, 10), '8-10'));
  });
  it('styrke efter 12 gentagelser: tungere og færre', () => {
    const s = suggestForGoal(sets(60, 12, 12, 12), '', 'strength');
    expect(s).toEqual({ kind: 'switch', kg: 70, reps: 6 });
  });
  it('udholdenhed efter 6 gentagelser: lettere og flere', () => {
    const s = suggestForGoal(sets(80, 6, 6, 6), '', 'endurance');
    expect(s?.kind).toBe('switch');
    expect(s && 'kg' in s ? s.kg : 0).toBeLessThan(80);
    expect(s?.reps).toBe(15);
  });
  it('muskler inden for 8–12: dobbelt progression', () => {
    expect(suggestForGoal(sets(50, 12, 12, 12), '', 'muscle')).toEqual({ kind: 'addWeight', kg: 52.5, reps: 8 });
    expect(suggestForGoal(sets(50, 9, 9, 8), '', 'muscle')).toEqual({ kind: 'addReps', kg: 50, reps: 9 });
  });
  it('kropsvægt: flere gentagelser', () => {
    expect(suggestForGoal(sets(0, 10), '', 'strength')).toEqual({ kind: 'addRepsBodyweight', reps: 11 });
  });
  it('planens mål', () => {
    expect(goalFromPlan('strength')).toBe('strength');
    expect(goalFromPlan('health')).toBeNull();
    expect(weightForReps(estimate1RM(100, 5), 5)).toBe(100);
  });
});
