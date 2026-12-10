import { da } from '@/i18n/strings/da';

import { planFromTemplate } from '../training/plan';
import { decodeShareCode, encodeShareCode } from './code';
import { buildPlanPayload, readPlanPayload } from './plan-payload';

const meal = {
  targetKcal: 2200,
  meals: [
    {
      slot: 'dinner',
      options: [
        { name: 'Laks med kartofler', kcal: 650, proteinG: 40, carbsG: 60, fatG: 25, ingredients: ['laks', 'kartofler'], tags: ['fish'] },
        { name: 'Kylling med ris', kcal: 640, proteinG: 45, carbsG: 70, fatG: 15, ingredients: ['kylling', 'ris'], tags: ['meat'] },
      ],
    },
  ],
};

describe('plan fra træner', () => {
  it('kommer helt igennem en kode', () => {
    const training = planFromTemplate('upper-lower', da.templateText)!;
    const code = encodeShareCode('plan', buildPlanPayload('Mads', 'Kør på!', training, null));
    const decoded = decodeShareCode(code);
    expect(decoded.ok).toBe(true);
    const plan = readPlanPayload(decoded.ok ? decoded.data : null, { diet: 'omnivore', excludedFoods: [] });
    expect(plan?.from).toBe('Mads');
    expect(plan?.note).toBe('Kør på!');
    expect(plan?.training?.days.length).toBe(training.days.length);
    expect(plan?.meal).toBeNull();
  });

  it('fjerner retter, der ikke passer til klientens fravalg', () => {
    const plan = readPlanPayload({ from: 'Mads', meal }, { diet: 'omnivore', excludedFoods: ['laks'] });
    expect(plan?.meal?.meals[0].options.map((o) => o.name)).toEqual(['Kylling med ris']);
    expect(plan?.removedDishes).toBe(1);
  });

  it('afviser koder uden brugbar plan', () => {
    expect(readPlanPayload({ from: 'x' }, { diet: 'omnivore', excludedFoods: [] })).toBeNull();
    expect(readPlanPayload('tekst', { diet: 'omnivore', excludedFoods: [] })).toBeNull();
  });

  it('bevarer alt til billeder, guide og video (ref, engelsk navn, tid, sport) og opskriftens ingredienser', () => {
    const training = planFromTemplate('running', da.templateText)!;
    const code = encodeShareCode('plan', buildPlanPayload('Mads', '', training, meal as never));
    const decoded = decodeShareCode(code);
    const plan = readPlanPayload(decoded.ok ? decoded.data : null, { diet: 'omnivore', excludedFoods: [] })!;
    const day = plan.training!.days.find((d) => d.id === 'strength')!;
    expect(day.exercises[0].ref).toBe(training.days.find((d) => d.id === 'strength')!.exercises[0].ref);
    expect(plan.training!.days[0].exercises[0].minutes).toBe(35);
    expect(plan.training!.days[0].met).toBe(8);
    expect(plan.training!.sport).toBe('running');
    expect(plan.meal!.meals[0].options[0].ingredients).toEqual(['laks', 'kartofler']);
  });

  it('bevarer det engelske navn fra en AI-plan, så billeder findes', () => {
    const aiPlan = { name: 'Ben', level: 'beginner', goal: 'strength', daysPerWeek: 2, equipment: 'gym', notes: '', days: [{ id: 'a', name: 'Ben', focus: '', exercises: [{ name: 'Benpres', en: 'Leg Press', sets: 3, reps: '10', restSec: 90 }] }] };
    const code = encodeShareCode('plan', { from: 'Mads', training: aiPlan });
    const decoded = decodeShareCode(code);
    const plan = readPlanPayload(decoded.ok ? decoded.data : null, { diet: 'omnivore', excludedFoods: [] })!;
    expect(plan.training!.days[0].exercises[0].en).toBe('Leg Press');
  });
});

describe('vitaminer i delekoden', () => {
  const prefs = { diet: 'omnivore', excludedFoods: [] } as unknown as Parameters<typeof readPlanPayload>[1];
  it('kan sende kun en vitaminliste', () => {
    const payload = buildPlanPayload('Træner', '', null, null, [{ name: 'D-vitamin', amount: '10 µg', time: 'morning' }]);
    const read = readPlanPayload(JSON.parse(JSON.stringify(payload)), prefs);
    expect(read?.supplements).toEqual([{ name: 'D-vitamin', amount: '10 µg', time: 'morning' }]);
    expect(read?.training).toBeNull();
  });
  it('springer ugyldige rækker over', () => {
    const read = readPlanPayload({ from: 'T', supplements: [{ name: 'X', time: 'nat' }, { name: ' ', time: 'morning' }] }, prefs);
    expect(read).toBeNull();
  });
});

describe('vitaminer gennem hele koden', () => {
  it('overlever encode → decode', () => {
    const payload = buildPlanPayload('Træner', 'Husk dem', null, null, [{ name: 'Omega-3', amount: '1 kapsel', time: 'evening' }]);
    const decoded = decodeShareCode(encodeShareCode('plan', payload));
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    const read = readPlanPayload(decoded.data, { diet: 'omnivore', excludedFoods: [] } as unknown as Parameters<typeof readPlanPayload>[1]);
    expect(read?.supplements).toEqual([{ name: 'Omega-3', amount: '1 kapsel', time: 'evening' }]);
    expect(read?.note).toBe('Husk dem');
  });
});

describe('træningstider i delekoden', () => {
  it('aftaler kommer med og valideres', () => {
    const { buildPlanPayload, readPlanPayload } = jest.requireActual('./plan-payload') as typeof import('./plan-payload');
    const payload = buildPlanPayload('Sara', '', null, null, [], [
      { date: '2026-12-18', time: '17:00', title: 'PT med Sara' },
    ]);
    const prefs = { diet: 'omnivore', excludedFoods: [] } as never;
    const got = readPlanPayload(JSON.parse(JSON.stringify(payload)), prefs);
    expect(got?.events).toEqual([{ date: '2026-12-18', time: '17:00', title: 'PT med Sara' }]);
    expect(readPlanPayload({ from: 'x', events: [{ date: 'nej', title: 'y' }] }, prefs)).toBeNull();
  });
});
