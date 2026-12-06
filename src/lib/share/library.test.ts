import { da } from '@/i18n/strings/da';

import { planFromTemplate } from '../training/plan';
import { addToLibrary, parseLibrary, removeFromLibrary } from './library';

const meal = { targetKcal: 2000, meals: [{ slot: 'lunch' as const, options: [{ name: 'Salat', kcal: 500, proteinG: 30, carbsG: 40, fatG: 20, ingredients: [], tags: [] }] }] };

describe('mine planer', () => {
  it('gemmer trænings- og kostplaner, nyeste først, uden dubletter', () => {
    const a = planFromTemplate('ppl', da.templateText)!;
    const b = planFromTemplate('home', da.templateText)!;
    let { lib } = addToLibrary({ training: [], meal: [] }, 'training', a, a.name, '2026-12-01');
    ({ lib } = addToLibrary(lib, 'training', b, b.name, '2026-12-02', 'Sara'));
    const again = addToLibrary(lib, 'training', { ...a, createdAt: 'en anden tid' }, a.name, '2026-12-06');
    lib = again.lib;
    expect(lib.training.map((s) => s.name)).toEqual([a.name, b.name]);
    expect(lib.training[1].forClient).toBe('Sara');
    ({ lib } = addToLibrary(lib, 'meal', meal, 'Kost 2000', '2026-12-06'));
    expect(lib.meal.length).toBe(1);
    expect(parseLibrary(JSON.stringify(lib))).toEqual(lib);
    expect(removeFromLibrary(lib, 'training', again.id).training.length).toBe(1);
  });

  it('tåler ødelagte data', () => {
    expect(parseLibrary('ødelagt')).toEqual({ training: [], meal: [] });
  });
});
