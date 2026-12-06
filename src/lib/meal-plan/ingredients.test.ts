import { dayPart, groupByDayPart, toEntries } from '../food-log/food-log';
import { buildShoppingList, categorize, splitIngredient } from './ingredients';

describe('splitIngredient', () => {
  it('deler mængde og navn', () => {
    expect(splitIngredient('60 g havregryn')).toEqual({ amount: '60 g', name: 'havregryn' });
    expect(splitIngredient('2 æg (ca. 120 g)')).toEqual({ amount: '2', name: 'æg (ca. 120 g)' });
    expect(splitIngredient('250 ml mælk')).toEqual({ amount: '250 ml', name: 'mælk' });
    expect(splitIngredient('½ avocado')).toEqual({ amount: '½', name: 'avocado' });
    expect(splitIngredient('Salt og peber')).toEqual({ amount: '', name: 'Salt og peber' });
  });
});

describe('categorize', () => {
  it('finder afdeling på flere sprog', () => {
    expect(categorize('Kyllingebryst')).toBe('meatFish');
    expect(categorize('skyr')).toBe('dairyEggs');
    expect(categorize('broccoli')).toBe('produce');
    expect(categorize('havregryn')).toBe('pantry');
    expect(categorize('Lax')).toBe('meatFish');
    expect(categorize('kanel')).toBe('other');
  });
});

describe('buildShoppingList', () => {
  it('lægger ens varer sammen og sorterer efter afdeling', () => {
    const list = buildShoppingList(['60 g havregryn', '150 g kylling', '20 g havregryn', '2 æg (ca. 120 g)', '1 æg']);
    expect(list.map((i) => [i.name, i.amount, i.category])).toEqual([
      ['Kylling', '150 g', 'meatFish'],
      ['Æg', '3', 'dairyEggs'],
      ['Havregryn', '80 g', 'pantry'],
    ]);
  });
  it('skriver mængder efter hinanden, når de ikke kan lægges sammen', () => {
    expect(buildShoppingList(['salt', '1 tsk salt'])[0].amount).toBe('1 tsk');
  });
});

describe('dayPart', () => {
  it('grupperer efter tid på dagen', () => {
    expect(['07:30', '12:00', '15:10', '19:45'].map((x) => dayPart(x))).toEqual(['morning', 'midday', 'afternoon', 'evening']);
    const entries = [
      ...toEntries([{ name: 'A', amount: '', kcal: 1, proteinG: 0, carbsG: 0, fatG: 0 }], 'plan', new Date(2026, 0, 1, 7, 0)),
      ...toEntries([{ name: 'B', amount: '', kcal: 1, proteinG: 0, carbsG: 0, fatG: 0 }], 'ai', new Date(2026, 0, 1, 19, 0)),
    ];
    expect(groupByDayPart(entries).map((g) => g.part)).toEqual(['morning', 'evening']);
  });
});
