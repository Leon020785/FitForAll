import { addToPlanDay, exerciseSuggestPrompt, extractExerciseTags } from './exercise-suggest';
import type { TrainingPlan } from '../training/plan';

describe('extractExerciseTags', () => {
  it('finder forslag og fjerner koden', () => {
    const r = extractExerciseTags('Prøv pull-ups.\n[[exercise:Pull-ups|3|6-8]]');
    expect(r.text).toBe('Prøv pull-ups.');
    expect(r.suggestions).toEqual([{ name: 'Pull-ups', sets: 3, reps: '6-8' }]);
  });
  it('begrænser sæt og antal', () => {
    const r = extractExerciseTags('[[exercise:A|99|5]][[exercise:B|0|5]][[exercise:C|3|5]][[exercise:D|3|5]]');
    expect(r.suggestions.map((s) => s.sets)).toEqual([10, 1, 3]);
  });
});

describe('addToPlanDay', () => {
  const plan = { name: 'P', goal: 'muscle', daysPerWeek: 2, days: [{ id: 'a', name: 'Ryg', exercises: [] }, { id: 'b', name: 'Ben', exercises: [] }] } as unknown as TrainingPlan;
  it('lægger øvelsen sidst i det valgte pas', () => {
    const next = addToPlanDay(plan, 'a', { name: 'Pullups', sets: 3, reps: '8' });
    expect(next.days[0].exercises).toHaveLength(1);
    expect(next.days[0].exercises[0]).toMatchObject({ name: 'Pullups', sets: 3, reps: '8', restSec: 90 });
    expect(next.days[1].exercises).toHaveLength(0);
  });
});

describe('exerciseSuggestPrompt', () => {
  it('nævner passet i gang og planens pas', () => {
    const text = exerciseSuggestPrompt('Ryg', ['Ryg', 'Ben']).join('\n');
    expect(text).toContain('"Ryg" lige nu');
    expect(text).toContain('Pas i træningsplanen: Ryg, Ben');
  });
});
