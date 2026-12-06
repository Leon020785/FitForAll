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
});
