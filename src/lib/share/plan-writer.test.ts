import { buildMealPlan, buildTrainingPlan, dayDrafts, mealDraftText, mealDrafts, parseExerciseLine, type MealDraft } from './plan-writer';

const meal = (over: Partial<MealDraft>): MealDraft => ({ title: '', time: '', text: '', kcal: '', protein: '', ...over });

describe('træneren skriver selv', () => {
  it('kostplan: kcal fordeles, navne og rækkefølge bevares', () => {
    const r = buildMealPlan('2000', [
      meal({ title: 'Måltid 1', text: '80 g havregryn\n250 ml mælk', time: '07:00' }),
      meal({ title: 'Måltid 2', text: 'Kylling og ris', kcal: '800', protein: '50' }),
      meal({ title: 'Måltid 3', text: 'Skyr' }),
    ]);
    if ('error' in r) throw new Error(r.error);
    expect(r.plan.targetKcal).toBe(2000);
    expect(r.plan.meals.map((m) => m.title)).toEqual(['Måltid 1', 'Måltid 2', 'Måltid 3']);
    expect(r.plan.meals.map((m) => m.options[0].kcal)).toEqual([600, 800, 600]);
    expect(r.plan.meals[1].options[0].proteinG).toBe(50);
    expect(r.plan.meals[0].time).toBe('07:00');
    expect(r.plan.meals[0].options[0].ingredients).toEqual(['80 g havregryn', '250 ml mælk']);
  });

  it('faste måltider sorteres i dagens rækkefølge', () => {
    const r = buildMealPlan('1800', [meal({ title: 'Aftensmad', slot: 'dinner', text: 'Laks' }), meal({ title: 'Morgenmad', slot: 'breakfast', text: 'Æg' })]);
    if ('error' in r) throw new Error(r.error);
    expect(r.plan.meals.map((m) => m.slot)).toEqual(['breakfast', 'dinner']);
  });

  it('fejl ved manglende mad eller kcal', () => {
    expect(buildMealPlan('2000', [meal({ title: 'X' })])).toEqual({ error: 'needFood' });
    expect(buildMealPlan('', [meal({ text: 'Æg' })])).toEqual({ error: 'needKcal' });
    expect('plan' in buildMealPlan('', [meal({ text: 'Æg', kcal: '300' })])).toBe(true);
  });

  it('en gemt kostplan kan rettes igen', () => {
    const r = buildMealPlan('2000', [meal({ title: 'Måltid 1', text: 'Havregryn' })]);
    if ('error' in r) throw new Error(r.error);
    const d = mealDrafts(r.plan, () => 'Morgenmad');
    expect(d.meals[0]).toMatchObject({ title: 'Måltid 1', text: 'Havregryn', kcal: '2000' });
    expect(mealDraftText(d.dayKcal, d.meals)).toContain('Måltid 1 – 2000 kcal:\n- Havregryn');
  });

  it('øvelseslinjer', () => {
    expect(parseExerciseLine('Squat 3x8')).toEqual({ name: 'Squat', sets: 3, reps: '8' });
    expect(parseExerciseLine('Bænkpres 4 x 8-10')).toEqual({ name: 'Bænkpres', sets: 4, reps: '8–10' });
    expect(parseExerciseLine('Planke 3x30 sek')).toEqual({ name: 'Planke', sets: 3, reps: '30 sek' });
    expect(parseExerciseLine('Løb 20 min')).toEqual({ name: 'Løb', sets: 1, reps: '20 min', minutes: 20 });
    expect(parseExerciseLine('Face pulls')).toEqual({ name: 'Face pulls', sets: 3, reps: '10' });
    expect(parseExerciseLine('  ')).toBeNull();
  });

  it('træningsplan bygges og kan rettes igen', () => {
    const p = buildTrainingPlan('Klara – styrke', [
      { name: 'Ben', focus: 'Lår og baller', text: 'Squat 3x8\nHip thrust 3x10' },
      { name: 'Tom', focus: '', text: '' },
    ]);
    expect(p?.days).toHaveLength(1);
    expect(p?.name).toBe('Klara – styrke');
    expect(dayDrafts(p!)[0].text).toBe('Squat 3x8\nHip thrust 3x10');
    expect(buildTrainingPlan('x', [{ name: 'A', focus: '', text: '' }])).toBeNull();
  });
});
