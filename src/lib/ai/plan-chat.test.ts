import { buildPlanChatInstruction, parsePlanChatReply } from './plan-chat';

const diet = { diet: 'omnivore' as const, excludedFoods: ['fisk'] };

describe('buildPlanChatInstruction', () => {
  it('nævner kcal-mål, fravalg og JSON-kuverten', () => {
    const text = buildPlanChatInstruction(1800, diet);
    expect(text).toContain('ca. 1800 kcal');
    expect(text).toContain('fisk');
    expect(text).toContain('"reply"');
  });
});

describe('parsePlanChatReply', () => {
  it('læser kun tekst, når der ingen plan er', () => {
    const r = parsePlanChatReply('{"reply":"Hvad kan du lide til morgenmad?","plan":null}', 1800, diet);
    expect(r).toEqual({ reply: 'Hvad kan du lide til morgenmad?', parsed: null });
  });

  it('læser tekst og en gyldig plan', () => {
    const json = JSON.stringify({
      reply: 'Her er din plan!',
      plan: {
        meals: [
          {
            slot: 'breakfast',
            options: [{ name: 'Æg og rugbrød', kcal: 450, ingredients: ['æg'], tags: ['egg'] }],
          },
        ],
      },
    });
    const r = parsePlanChatReply(json, 1800, diet);
    expect(r.reply).toBe('Her er din plan!');
    expect(r.parsed?.plan.meals[0].options[0].name).toBe('Æg og rugbrød');
  });

  it('beholder teksten men dropper en ugyldig plan', () => {
    const r = parsePlanChatReply('{"reply":"Klar","plan":{"meals":[]}}', 1800, diet);
    expect(r).toEqual({ reply: 'Klar', parsed: null });
  });

  it('bruger almindelig tekst, hvis AI\'en ikke svarer med JSON', () => {
    expect(parsePlanChatReply('Hej! Hvad kan du lide?', 1800, diet).reply).toBe('Hej! Hvad kan du lide?');
  });
});
