import { splitIngredient } from './ingredients';
import { mealTimes, buildOption, buildReadyPlan, DISHES, formatPieces, planSummary, READY_PLAN_IDS, type DishId } from './ready-plans';

const omnivore = { diet: 'omnivore' as const, excludedFoods: [] };

describe('buildOption', () => {
  it('rammer kcal-målet inden for 15 % for alle retter (hele stk. kan ikke ramme præcist)', () => {
    for (const id of Object.keys(DISHES) as DishId[]) {
      for (const target of [350, 600, 900]) {
        const o = buildOption(id, target, 'da');
        expect({ at: `${id} @ ${target}`, ok: Math.abs(o.kcal - target) / target < 0.15 }).toEqual({ at: `${id} @ ${target}`, ok: true });
      }
    }
  });

  it('regner makroer, der passer til kcal (4/4/9)', () => {
    for (const id of Object.keys(DISHES) as DishId[]) {
      const o = buildOption(id, 600, 'en');
      const fromMacros = o.proteinG * 4 + o.carbsG * 4 + o.fatG * 9;
      expect({ at: id, ok: Math.abs(fromMacros - o.kcal) / o.kcal < 0.12 }).toEqual({ at: id, ok: true });
    }
  });

  it('skriver mængder, som indkøbslisten kan læse', () => {
    const o = buildOption('ryeEgg', 500, 'da');
    for (const line of o.ingredients) expect({ line, ok: splitIngredient(line).amount !== '' }).toEqual({ line, ok: true });
    expect(o.ingredients.some((l) => l.endsWith('stk æg'))).toBe(true);
  });

  it('bruger sproget', () => {
    expect(buildOption('oatsBerries', 500, 'sv').name).toBe('Havregrynsgröt med bär');
    expect(buildOption('oatsBerries', 500, 'en').ingredients.join()).toContain('rolled oats');
  });
});

describe('formatPieces', () => {
  it('bruger komma på dansk og svensk', () => {
    expect(formatPieces(1.5, 'da')).toBe('1,5');
    expect(formatPieces(1.5, 'en')).toBe('1.5');
    expect(formatPieces(2, 'sv')).toBe('2');
  });
});

describe('buildReadyPlan', () => {
  it('rammer dagens mål inden for 6 % for alle planer', () => {
    for (const id of READY_PLAN_IDS) {
      for (const target of [1600, 2200, 3000]) {
        const plan = buildReadyPlan(id, target, omnivore, 'da');
        expect(plan).not.toBeNull();
        const total = planSummary(plan!).kcal;
        expect({ at: `${id} @ ${target}`, ok: Math.abs(total - target) / target < 0.06 }).toEqual({ at: `${id} @ ${target}`, ok: true });
        expect(plan!.readyPlan).toBe(id);
      }
    }
  });

  it('høj protein giver mest protein', () => {
    const p = (id: (typeof READY_PLAN_IDS)[number]) => planSummary(buildReadyPlan(id, 2200, omnivore, 'da')!).proteinG;
    for (const other of READY_PLAN_IDS.filter((x) => x !== 'highProtein')) {
      expect(p('highProtein')).toBeGreaterThan(p(other));
    }
  });

  it('vegetarisk og vegansk: ingen kød eller fisk, og vegansk ingen mejeri eller æg', () => {
    const veg = buildReadyPlan('vegetarian', 2000, { diet: 'vegetarian', excludedFoods: [] }, 'da')!;
    const vegan = buildReadyPlan('vegetarian', 2000, { diet: 'vegan', excludedFoods: [] }, 'da')!;
    const tags = (p: typeof veg) => p.meals.flatMap((m) => m.options.flatMap((o) => o.tags));
    expect(tags(veg)).not.toContain('meat');
    expect(tags(veg)).not.toContain('fish');
    for (const t of ['meat', 'fish', 'dairy', 'egg'] as const) expect(tags(vegan)).not.toContain(t);
    expect(vegan.meals).toHaveLength(4);
  });

  it('fjerner fravalgt mad og afviser planer, der ikke passer', () => {
    const noSalmon = buildReadyPlan('classic', 2000, { diet: 'omnivore', excludedFoods: ['laks'] }, 'da')!;
    expect(noSalmon.meals[3].options.map((o) => o.name)).toEqual(['Pasta bolognese']);
    expect(buildReadyPlan('classic', 2000, { diet: 'vegan', excludedFoods: [] }, 'da')).toBeNull();
    expect(buildReadyPlan('classic', 2000, { diet: 'keto', excludedFoods: [] }, 'da')).toBeNull();
  });
});

describe('mealTimes', () => {
  it('fordeler måltiderne over dagen', () => {
    expect(mealTimes(undefined)).toEqual(['07:00', '12:15', '16:00', '20:00']);
    expect(mealTimes({ mode: 'set', first: '16:00', last: '04:00' })).toEqual(['16:00', '20:45', '00:30', '04:00']);
  });
});

describe('navne på flere sprog', () => {
  it('tysk har navn på alle fødevarer og retter', () => {
    const { EXTRA_NAMES } = jest.requireActual('./ready-names') as typeof import('./ready-names');
    const { FOODS } = jest.requireActual('./ready-foods') as typeof import('./ready-foods');
    const { DISHES } = jest.requireActual('./ready-plans') as typeof import('./ready-plans');
    const de = EXTRA_NAMES.de!;
    expect(Object.keys(de.foods).sort()).toEqual(Object.keys(FOODS).sort());
    expect(Object.keys(de.dishes).sort()).toEqual(Object.keys(DISHES).sort());
  });
});
