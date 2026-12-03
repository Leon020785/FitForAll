import { da } from '../../i18n/strings/da';
import { estimateMinutes, nextPlanDay, parsePlan, planFromTemplate, TEMPLATES } from './plan';
import type { WorkoutEntry } from './training';

const entry = (planDayId: string | null): WorkoutEntry => ({
  id: planDayId ?? 'x',
  date: '2026-12-01',
  time: '07:00',
  name: 'x',
  type: 'strength',
  minutes: 45,
  met: 5,
  kcal: 200,
  source: 'plan',
  planDayId,
  exercises: [],
});

describe('parsePlan', () => {
  it('læser en gyldig plan og retter småfejl', () => {
    const plan = parsePlan({
      name: 'PPL',
      level: 'advanced',
      goal: 'muscle',
      daysPerWeek: 6,
      equipment: 'gym',
      days: [
        { id: 'push', name: 'Push', exercises: [{ name: 'Bænkpres', sets: 4, reps: 8, restSec: 150 }] },
        { id: 'push', name: 'Push 2', exercises: [{ name: 'Dips', sets: 3, reps: '8–10' }] },
        { name: 'Tom', exercises: [] },
      ],
    })!;
    expect(plan.days).toHaveLength(2);
    expect(plan.days[0].exercises[0].reps).toBe('8');
    expect(plan.days[1].id).toBe('push-2');
    expect(plan.days[1].exercises[0].restSec).toBe(90);
  });

  it('afviser planer uden dage og bruger standardværdier', () => {
    expect(parsePlan({ days: [] })).toBeNull();
    expect(parsePlan('nej')).toBeNull();
    const plan = parsePlan({ level: 'pro', days: [{ name: 'A', exercises: [{ name: 'Squat', sets: 3, reps: '5' }] }] })!;
    expect(plan.level).toBe('beginner');
    expect(plan.name).toBe('Min træningsplan');
  });
});

describe('nextPlanDay', () => {
  const plan = planFromTemplate('ppl', da.templateText)!;
  it('starter med første pas og går videre i rækkefølge', () => {
    expect(nextPlanDay(plan, []).id).toBe('push');
    expect(nextPlanDay(plan, [entry('push'), entry(null)]).id).toBe('pull');
    expect(nextPlanDay(plan, [entry('legs')]).id).toBe('push');
  });
});

describe('skabeloner', () => {
  it('alle skabeloner er gyldige planer', () => {
    for (const t of TEMPLATES) expect(parsePlan(planFromTemplate(t.id, da.templateText))).not.toBeNull();
  });
  it('anslår en realistisk varighed', () => {
    const minutes = estimateMinutes(planFromTemplate('ppl', da.templateText)!.days[0]);
    expect(minutes).toBeGreaterThan(30);
    expect(minutes).toBeLessThan(120);
  });
});
