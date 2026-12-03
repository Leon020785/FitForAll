import { filterAllowedFoods, isFoodAllowed, normalizeExclusions, type FoodItem } from './diet';

const steak: FoodItem = { name: 'Bøf', tags: ['meat'] };
const salmon: FoodItem = { name: 'Laks', tags: ['fish'] };
const skyr: FoodItem = { name: 'Skyr', tags: ['dairy'] };
const eggs: FoodItem = { name: 'Æg', tags: ['egg'] };
const oats: FoodItem = { name: 'Havregryn', tags: ['plant', 'highCarb'] };
const salad: FoodItem = { name: 'Salat', tags: ['plant'], ingredients: ['tun'] };

const allowed = (food: FoodItem, diet: Parameters<typeof isFoodAllowed>[1]['diet']) =>
  isFoodAllowed(food, { diet, excludedFoods: [] });

describe('kostformer', () => {
  it('altædende tillader alt', () => {
    expect([steak, salmon, skyr, eggs, oats].every((f) => allowed(f, 'omnivore'))).toBe(true);
  });
  it('vegetar udelukker kød og fisk', () => {
    expect(allowed(steak, 'vegetarian')).toBe(false);
    expect(allowed(salmon, 'vegetarian')).toBe(false);
    expect(allowed(skyr, 'vegetarian')).toBe(true);
  });
  it('veganer udelukker alle animalske fødevarer', () => {
    expect([steak, salmon, skyr, eggs].some((f) => allowed(f, 'vegan'))).toBe(false);
    expect(allowed(oats, 'vegan')).toBe(true);
  });
  it('pescetar tillader fisk, men ikke kød', () => {
    expect(allowed(salmon, 'pescetarian')).toBe(true);
    expect(allowed(steak, 'pescetarian')).toBe(false);
  });
  it('carnivore udelukker plantekost', () => {
    expect(allowed(steak, 'carnivore')).toBe(true);
    expect(allowed(oats, 'carnivore')).toBe(false);
  });
  it('keto udelukker kulhydratrige fødevarer', () => {
    expect(allowed(oats, 'keto')).toBe(false);
    expect(allowed(eggs, 'keto')).toBe(true);
  });
});

describe('fravalgte fødevarer', () => {
  it('fanger fravalg i navnet uanset store og små bogstaver', () => {
    expect(isFoodAllowed(salmon, { diet: 'omnivore', excludedFoods: ['LAKS'] })).toBe(false);
  });
  it('fanger fravalg i ingredienserne', () => {
    expect(isFoodAllowed(salad, { diet: 'omnivore', excludedFoods: ['tun'] })).toBe(false);
  });
  it('filterAllowedFoods fjerner både kostform og fravalg', () => {
    const result = filterAllowedFoods([steak, salmon, skyr, oats], {
      diet: 'pescetarian',
      excludedFoods: ['skyr'],
    });
    expect(result.map((f) => f.name)).toEqual(['Laks', 'Havregryn']);
  });
});

describe('normalizeExclusions', () => {
  it('trimmer, laver små bogstaver og fjerner dubletter og tomme', () => {
    expect(normalizeExclusions([' Fisk ', 'fisk', '', 'Nødder'])).toEqual(['fisk', 'nødder']);
  });
});
