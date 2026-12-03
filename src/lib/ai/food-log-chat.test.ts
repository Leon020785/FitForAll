import { buildFoodLogInstruction, describeFoodLog, parseFoodLogReply } from './food-log-chat';

const egg = { name: 'Æg', amount: '2 stk.', kcal: 155, proteinG: 13, carbsG: 1, fatG: 11 };

describe('describeFoodLog', () => {
  it('siger, når intet er logget', () => {
    expect(describeFoodLog([])).toContain('ikke logget');
  });
  it('lister mad og total', () => {
    const text = describeFoodLog([egg, { ...egg, name: 'Toast', kcal: 100 }]);
    expect(text).toContain('Æg (2 stk.)');
    expect(text).toContain('I alt ca. 255 kcal');
  });
});

describe('buildFoodLogInstruction', () => {
  it('nævner dagsbehov og JSON-formatet', () => {
    const text = buildFoodLogInstruction([egg], 2400);
    expect(text).toContain('ca. 2400 kcal');
    expect(text).toContain('"foods"');
    expect(text).toContain('Æg');
    expect(text).toContain('billede');
  });
  it('beder om profil, når dagsbehovet mangler', () => {
    expect(buildFoodLogInstruction([], null)).toContain('profilen');
  });
});

describe('parseFoodLogReply', () => {
  it('læser tekst og madvarer', () => {
    const r = parseFoodLogReply(
      '{"reply":"Godt startet!","foods":[{"name":"Æg","amount":"2 stk.","kcal":155,"proteinG":13,"carbsG":1,"fatG":11}]}',
    );
    expect(r).toEqual({ reply: 'Godt startet!', foods: [egg] });
  });
  it('bruger almindelig tekst, hvis der ikke er JSON', () => {
    expect(parseFoodLogReply('Hvor meget pasta?')).toEqual({ reply: 'Hvor meget pasta?', foods: null });
  });
  it('giver foods null, når listen er null', () => {
    expect(parseFoodLogReply('{"reply":"Hvad fik du?","foods":null}').foods).toBeNull();
  });
});
