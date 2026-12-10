import { da } from '@/i18n/strings/da';

import { planFromTemplate } from '../training/plan';
import { addToLibrary, parseLibrary, removeFromLibrary, toggleFavorite, updateInLibrary } from './library';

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

  it('favoritter står øverst og slettes ikke, og planer kan rettes', () => {
    let lib = { training: [], meal: [] } as ReturnType<typeof parseLibrary>;
    const ids: string[] = [];
    for (let i = 0; i < 3; i++) {
      const r = addToLibrary(lib, 'meal', { ...meal, targetKcal: 1000 + i }, `Kost ${i}`, '2026-12-01');
      lib = r.lib;
      ids.push(r.id);
    }
    lib = toggleFavorite(lib, 'meal', ids[0]);
    expect(lib.meal.map((s) => s.name)).toEqual(['Kost 0', 'Kost 2', 'Kost 1']);
    for (let i = 3; i < 40; i++) lib = addToLibrary(lib, 'meal', { ...meal, targetKcal: 1000 + i }, `Kost ${i}`, '2026-12-02').lib;
    expect(lib.meal.length).toBe(30);
    expect(lib.meal[0]).toMatchObject({ name: 'Kost 0', favorite: true });
    lib = updateInLibrary(lib, 'meal', ids[0], { ...meal, targetKcal: 2500 }, 'Kost 0 ny', '2026-12-10');
    expect(lib.meal[0]).toMatchObject({ id: ids[0], name: 'Kost 0 ny', favorite: true, savedAt: '2026-12-10' });
    expect(lib.meal[0].plan.targetKcal).toBe(2500);
    lib = toggleFavorite(lib, 'meal', ids[0]);
    expect(lib.meal[0].favorite).toBe(false);
  });

  it('tåler ødelagte data', () => {
    expect(parseLibrary('ødelagt')).toEqual({ training: [], meal: [] });
  });
});
