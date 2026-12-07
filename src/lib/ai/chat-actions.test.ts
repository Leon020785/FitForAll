import { chatActionsPrompt, extractChatActions, hasActions } from './chat-actions';

describe('extractChatActions', () => {
  it('finder mad (afrundet som i madloggen) og fjerner koden fra teksten', () => {
    const r = extractChatActions('Godt valg!\n[[food:Snickers|1 bar (50 g)|245|4|30,5|12]]', []);
    expect(r.text).toBe('Godt valg!');
    expect(r.actions.foods).toEqual([{ name: 'Snickers', amount: '1 bar (50 g)', kcal: 245, proteinG: 4, carbsG: 31, fatG: 12 }]);
    expect(hasActions(r.actions)).toBe(true);
  });

  it('finder træning med type og MET', () => {
    const r = extractChatActions('[[workout:Løb 5 km|cardio|30|9.8]]', []);
    expect(r.actions.workouts).toEqual([{ name: 'Løb 5 km', type: 'cardio', minutes: 30, met: 9.8, exercises: [] }]);
  });

  it('sletter kun træninger, appen kender', () => {
    const r = extractChatActions('[[workout-delete:a1]] [[workout-delete:ukendt]] [[workout-delete:a1]]', ['a1']);
    expect(r.actions.deletes).toEqual(['a1']);
    expect(r.text).toBe('');
  });

  it('afviser urealistisk vand og søvn', () => {
    expect(extractChatActions('[[water:9000]]', []).actions.waterMl).toBeNull();
    expect(extractChatActions('[[water:500]]', []).actions.waterMl).toBe(500);
    expect(extractChatActions('[[sleep:20]]', []).actions.sleepMin).toBeNull();
    expect(extractChatActions('[[sleep:450]]', []).actions.sleepMin).toBe(450);
  });

  it('finder ønske om at ændre kostplanen', () => {
    const r = extractChatActions('Ok.\n[[plan-edit:Mere protein til morgenmad]]', []);
    expect(r.actions.planEdit).toBe('Mere protein til morgenmad');
  });

  it('ingen koder giver ingen handlinger', () => {
    const r = extractChatActions('Bare en almindelig besked.', []);
    expect(hasActions(r.actions)).toBe(false);
    expect(r.text).toBe('Bare en almindelig besked.');
  });

  it('afviser mad uden navn eller med for mange kcal', () => {
    expect(extractChatActions('[[food:Is|1 stk|99999|1|1|1]]', []).actions.foods).toEqual([]);
  });
});

describe('chatActionsPrompt', () => {
  it('nævner plan-edit kun når der er en kostplan', () => {
    expect(chatActionsPrompt(true).join('\n')).toContain('[[plan-edit:');
    expect(chatActionsPrompt(false).join('\n')).not.toContain('[[plan-edit:');
  });
});
