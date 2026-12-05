import { parsePlan, type TrainingPlan } from '../training/plan';
import { guideKey, parseGuide } from './guide';
import { addExerciseToPlan, parseMachineReply } from './machine';

const plan = parsePlan({
  name: 'PPL',
  days: [
    { id: 'push', name: 'Push', exercises: [{ name: 'Bænkpres', sets: 4, reps: '6–8' }] },
    { id: 'legs', name: 'Ben', exercises: [{ name: 'Squat', sets: 4, reps: '6–8' }] },
  ],
}) as TrainingPlan;

describe('guide', () => {
  it('læser trin og fejl', () => {
    expect(parseGuide('{"steps":["Sæt dig","Pres"],"avoid":["Lås ikke knæene"]}')).toEqual({
      steps: ['Sæt dig', 'Pres'],
      avoid: ['Lås ikke knæene'],
    });
  });
  it('afviser svar uden trin', () => {
    expect(parseGuide('{"steps":[]}')).toBeNull();
    expect(parseGuide('ikke json')).toBeNull();
  });
  it('laver en nøgle pr. sprog og øvelse', () => {
    expect(guideKey('dansk', ' Leg_Press ')).toBe('guide:dansk:leg_press');
  });
});

describe('maskine', () => {
  it('læser en genkendt maskine', () => {
    const reply = parseMachineReply(
      '{"found":true,"name":"Benpres","en":"Leg Press","muscles":["quadriceps","wings"],"steps":["Sæt fødderne"],"avoid":[],"dayId":"legs","sets":3,"reps":12,"restSec":90}',
      plan,
    );
    expect(reply.found).toBe(true);
    if (reply.found) {
      expect(reply.result).toMatchObject({ name: 'Benpres', en: 'Leg Press', muscles: ['quadriceps'], dayId: 'legs', reps: '12' });
    }
  });
  it('vælger første pas, hvis coachen foreslår et ukendt', () => {
    const reply = parseMachineReply('{"found":true,"name":"Benpres","steps":["x"],"dayId":"arms"}', plan);
    expect(reply.found && reply.result.dayId).toBe('push');
  });
  it('giver coachens besked videre, når intet blev fundet', () => {
    expect(parseMachineReply('{"found":false,"reply":"Jeg kan ikke se en maskine"}', plan)).toEqual({
      found: false,
      reply: 'Jeg kan ikke se en maskine',
    });
  });
  it('tilføjer øvelsen til det valgte pas uden dubletter', () => {
    const ex = { name: 'Benpres', en: 'Leg Press', sets: 3, reps: '10–12', restSec: 90 };
    const once = addExerciseToPlan(plan, 'legs', ex);
    const twice = addExerciseToPlan(once, 'legs', { ...ex, sets: 4 });
    expect(twice.days[1].exercises.map((e) => `${e.name}:${e.sets}`)).toEqual(['Squat:4', 'Benpres:4']);
    expect(twice.days[0]).toBe(plan.days[0]);
  });
});
