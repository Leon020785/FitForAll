import { buildRecipeRequest, parsePartialRecipeReply, parseRecipeReply, recipeCacheKey, recipeVideoUrl } from './meal-recipe';

const option = { name: 'Laks med kartofler', kcal: 700, proteinG: 45, carbsG: 60, fatG: 28, ingredients: ['150 g laks', '250 g kartofler'], tags: [] };

describe('meal-recipe', () => {
  it('beder om 2 nemme opskrifter, eller 1 efter ønske', () => {
    expect(buildRecipeRequest(option, 'dinner', '18:30', { goal: 'Muskler', trainsToday: true })).toContain('Lav 2 nemme');
    const w = buildRecipeRequest(option, 'dinner', undefined, { goal: null, trainsToday: false, wish: 'uden ovn' });
    expect(w).toContain('Lav 1 ny opskrift');
    expect(w).toContain('uden ovn');
  });

  it('læser et gyldigt svar', () => {
    const r = parseRecipeReply(
      'Her: {"verdict":{"score":"great","text":"Godt.","bestTime":"afterTraining","why":"Protein."},"recipes":[{"title":"Laks i pande","minutes":20,"ingredients":["150 g laks"],"steps":["Steg laksen"]}]}',
    );
    expect(r?.verdict?.bestTime).toBe('afterTraining');
    expect(r?.recipes[0].title).toBe('Laks i pande');
  });

  it('afviser ugyldige felter og skrald', () => {
    expect(parseRecipeReply('ingen json')).toBeNull();
    const r = parseRecipeReply('{"verdict":{"score":"perfekt","text":"x","bestTime":"nu","why":""},"recipes":[{"title":"","ingredients":[],"steps":[]}]}');
    expect(r).toBeNull();
  });

  it('cache-nøgle er stabil og afhænger af retten', () => {
    expect(recipeCacheKey(option)).toBe(recipeCacheKey({ ...option }));
    expect(recipeCacheKey(option)).not.toBe(recipeCacheKey({ ...option, name: 'Kylling' }));
  });
});

describe('recipeVideoUrl', () => {
  it('laver et YouTube-søgelink med rettens navn og ordet for opskrift', () => {
    expect(recipeVideoUrl(' Kylling med ris ', 'opskrift')).toBe(
      'https://www.youtube.com/results?search_query=Kylling%20med%20ris%20opskrift',
    );
  });
});

describe('parsePartialRecipeReply', () => {
  const full =
    '{"verdict":{"score":"good","text":"Godt måltid.","bestTime":"morning","why":"Energi."},"recipes":[' +
    '{"title":"Grød","minutes":10,"ingredients":["60 g havregryn"],"steps":["Kog."]},' +
    '{"title":"Overnight oats","minutes":5,"ingredients":["60 g havregryn"],"steps":["Rør sammen."]}]}';

  it('viser intet før noget er færdigt', () => {
    expect(parsePartialRecipeReply('{"verdict":{"score":"go')).toBeNull();
  });
  it('viser vurderingen, så snart den er færdig', () => {
    const cut = full.indexOf('"recipes"') + 12;
    const r = parsePartialRecipeReply(full.slice(0, cut));
    expect(r?.verdict?.score).toBe('good');
    expect(r?.recipes).toHaveLength(0);
  });
  it('viser første opskrift, mens nummer to skrives', () => {
    const cut = full.indexOf('Overnight') + 4;
    const r = parsePartialRecipeReply(full.slice(0, cut));
    expect(r?.recipes.map((x) => x.title)).toEqual(['Grød']);
  });
  it('hele svaret giver begge opskrifter', () => {
    expect(parsePartialRecipeReply(full)?.recipes).toHaveLength(2);
  });
});
