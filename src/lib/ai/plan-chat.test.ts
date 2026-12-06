import {
  buildPlanChatInstruction,
  CHAT_PHOTO_NOTE,
  parsePlanChatReply,
  parseProfileSuggestion,
  PLAN_PHOTO_NOTE,
} from './plan-chat';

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
    expect(r).toEqual({ reply: 'Hvad kan du lide til morgenmad?', parsed: null, profile: null, eatingTimes: null });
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
    expect(r).toEqual({ reply: 'Klar', parsed: null, profile: null, eatingTimes: null });
  });

  it('bruger almindelig tekst, hvis AI\'en ikke svarer med JSON', () => {
    expect(parsePlanChatReply('Hej! Hvad kan du lide?', 1800, diet).reply).toBe('Hej! Hvad kan du lide?');
  });
});

describe('profil fra chatten', () => {
  it('beder om profilen, når den mangler', () => {
    const text = buildPlanChatInstruction(null, diet);
    expect(text).toContain('profil mangler');
    expect(text).toContain('Lav IKKE en plan endnu');
  });

  it('læser et gyldigt profilforslag', () => {
    const reply = JSON.stringify({
      reply: 'Skal jeg gemme dette?',
      profile: {
        sex: 'female', ageYears: 50, heightCm: 165, weightKg: 70,
        activity: 'light', diet: 'vegetarian', excludedFoods: ['nødder'],
      },
      plan: null,
    });
    expect(parsePlanChatReply(reply, null, diet).profile).toEqual({
      sex: 'female', ageYears: 50, heightCm: 165, weightKg: 70,
      activity: 'light', diet: 'vegetarian', excludedFoods: ['nødder'],
    });
  });

  it('afviser et ufuldstændigt profilforslag', () => {
    expect(parseProfileSuggestion({ sex: 'female', ageYears: 50 })).toBeNull();
    expect(parseProfileSuggestion({ sex: 'x', ageYears: 50, heightCm: 1, weightKg: 1, activity: 'light' })).toBeNull();
  });

  it('ignorerer en plan, så længe profilen mangler', () => {
    const reply = JSON.stringify({
      reply: 'ok',
      plan: { meals: [{ slot: 'breakfast', options: [{ name: 'Æg', kcal: 300 }] }] },
    });
    expect(parsePlanChatReply(reply, null, diet).parsed).toBeNull();
  });
});

describe('billed-regler', () => {
  it('kostplan bruger billedet, men holder kcal-mål og fravalg', () => {
    expect(PLAN_PHOTO_NOTE).toContain('køleskabet');
    expect(PLAN_PHOTO_NOTE).toContain('fravalgene');
  });
  it('almindelig chat vurderer aldrig kroppe og stiller ingen diagnoser', () => {
    expect(CHAT_PHOTO_NOTE).toContain('aldrig kroppe');
    expect(CHAT_PHOTO_NOTE).toContain('diagnoser');
  });
});

describe('spisetider fra chatten', () => {
  const { parsePlanChatReply: parse } = jest.requireActual('./plan-chat') as typeof import('./plan-chat');
  const diet = { diet: 'omnivore' as const, excludedFoods: [] };
  it('læser gyldige tider og afviser ugyldige', () => {
    expect(parse('{"reply":"ok","plan":null,"profile":null,"eatingTimes":{"first":"13:00","last":"23:00"}}', 2000, diet).eatingTimes).toEqual({ first: '13:00', last: '23:00' });
    expect(parse('{"reply":"ok","eatingTimes":{"first":"kl 13","last":"23"}}', 2000, diet).eatingTimes).toBeNull();
    expect(parse('bare tekst', 2000, diet).eatingTimes).toBeNull();
  });
});
