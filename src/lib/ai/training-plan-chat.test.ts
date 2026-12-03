import { da } from '../../i18n/strings/da';
import { planFromTemplate } from '../training/plan';
import { buildTrainingPlanInstruction, describeTrainingPlan, parseTrainingPlanReply } from './training-plan-chat';

describe('træningsplan-chat', () => {
  it('instruktionen nævner opdeling, anbefalinger og læge ved skader', () => {
    const text = buildTrainingPlanInstruction(null);
    expect(text).toContain('push/pull/legs');
    expect(text).toContain('WHO 2020');
    expect(text).toContain('fysioterapeut');
    expect(text).toContain('ingen træningsplan');
  });

  it('beskriver den nuværende plan', () => {
    expect(describeTrainingPlan(planFromTemplate('ppl', da.templateText))).toContain('Bænkpres 4×6–8');
  });

  it('læser svar med og uden plan', () => {
    const r = parseTrainingPlanReply(
      '{"reply":"Her er din plan","plan":{"name":"Helkrop","daysPerWeek":3,"days":[{"id":"a","name":"A","exercises":[{"name":"Squat","sets":3,"reps":"8"}]}]}}',
    );
    expect(r.reply).toBe('Her er din plan');
    expect(r.plan?.days[0].exercises[0].name).toBe('Squat');
    expect(parseTrainingPlanReply('Hvor mange dage kan du træne?')).toEqual({
      reply: 'Hvor mange dage kan du træne?',
      plan: null,
    });
  });
});
