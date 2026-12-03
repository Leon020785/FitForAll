import { extractJson, MealPlanParseError, parseMealPlan, sumSelected } from './parse';

const omnivore = { diet: 'omnivore' as const, excludedFoods: [] };

const aiText = `Her er din plan:
\`\`\`json
{"meals":[
  {"slot":"dinner","time":"18:30","options":[
    {"name":"Laks med kartofler","kcal":650,"proteinG":40,"carbsG":55,"fatG":28,"ingredients":["laks","kartofler"],"tags":["fish"]},
    {"name":"Kylling og ris","kcal":620,"proteinG":45,"carbsG":60,"fatG":18,"ingredients":["kylling","ris"],"tags":["meat","highCarb"]}
  ]},
  {"slot":"breakfast","time":"07:00","options":[
    {"name":"Havregrød med bær","kcal":420,"proteinG":18,"carbsG":60,"fatG":10,"ingredients":["havregryn","skyr","bær"],"tags":["dairy","plant","highCarb"]},
    {"name":"Uden kcal","proteinG":1}
  ]},
  {"slot":"midnight","options":[{"name":"X","kcal":100}]}
]}
\`\`\``;

describe('extractJson', () => {
  it('finder JSON inde i tekst og kodeblokke', () => {
    expect(extractJson('svar: {"a":1} tak')).toEqual({ a: 1 });
  });
  it('kaster ved manglende JSON', () => {
    expect(() => extractJson('ingen json')).toThrow(MealPlanParseError);
  });
});

describe('parseMealPlan', () => {
  it('sorterer måltider i dagens rækkefølge og dropper ugyldige', () => {
    const { plan } = parseMealPlan(aiText, 1800, omnivore);
    expect(plan.meals.map((m) => m.slot)).toEqual(['breakfast', 'dinner']);
    expect(plan.meals[0].options).toHaveLength(1); // retten uden kcal er droppet
  });

  it('fjerner retter, der strider mod fravalg, og tæller dem', () => {
    const { plan, removedOptions } = parseMealPlan(aiText, 1800, {
      diet: 'omnivore',
      excludedFoods: ['laks'],
    });
    expect(plan.meals[1].options.map((o) => o.name)).toEqual(['Kylling og ris']);
    expect(removedOptions).toBe(1);
  });

  it('fjerner retter, der strider mod kostformen', () => {
    const { plan } = parseMealPlan(aiText, 1800, { diet: 'vegetarian', excludedFoods: [] });
    expect(plan.meals.map((m) => m.slot)).toEqual(['breakfast']); // aftensmad havde kun fisk/kød
  });

  it('kaster, hvis intet er tilbage', () => {
    expect(() => parseMealPlan('{"meals":[]}', 1800, omnivore)).toThrow(MealPlanParseError);
  });
});

describe('sumSelected', () => {
  it('summerer de valgte retter', () => {
    const { plan } = parseMealPlan(aiText, 1800, omnivore);
    expect(sumSelected(plan, [0, 1]).kcal).toBe(420 + 620);
  });
});
