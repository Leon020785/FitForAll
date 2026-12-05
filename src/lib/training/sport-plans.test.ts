import { ar } from '@/i18n/strings/ar';
import { da } from '@/i18n/strings/da';
import { en } from '@/i18n/strings/en';
import { sv } from '@/i18n/strings/sv';
import { getExercise, TEMPLATE_REFS } from '@/lib/exercises/library';
import { SPORTS } from '@/lib/sports';

import { finishActive, startActive } from './active';
import { estimateMinutes, parsePlan, planFromTemplate, TEMPLATES, templatesForSport, type ExerciseId } from './plan';

const LANGS = { da, sv, en, ar };

describe('sportsplaner', () => {
  it('der er en færdig plan til hver sport (undtagen styrke, som har sine egne)', () => {
    for (const sport of SPORTS.filter((s) => s !== 'strength')) {
      expect(templatesForSport(sport).length).toBeGreaterThan(0);
    }
  });

  it('alle planer kan laves på alle sprog uden manglende tekster eller enheder', () => {
    for (const [lang, strings] of Object.entries(LANGS)) {
      for (const tpl of TEMPLATES) {
        const plan = planFromTemplate(tpl.id, strings.templateText);
        expect(plan).not.toBeNull();
        for (const day of plan!.days) {
          expect(day.name).not.toBe(day.id);
          for (const e of day.exercises) {
            expect(e.name).toBeTruthy();
            expect(e.reps).not.toMatch(/[{}]/);
          }
        }
        // Planen overlever at blive gemt og læst igen.
        expect(parsePlan(JSON.parse(JSON.stringify(plan)))?.sport).toBe(tpl.sport);
        expect(lang).toBeTruthy();
      }
    }
  });

  it('alle faste koblinger peger på øvelser, der findes i biblioteket (billeder og guide)', () => {
    for (const [id, ref] of Object.entries(TEMPLATE_REFS) as [ExerciseId, string | null][]) {
      if (ref) expect([id, getExercise(ref)?.id]).toEqual([id, ref]);
    }
  });

  it('løbetur tæller med sin egen tid, ikke som styrkesæt', () => {
    const plan = planFromTemplate('running', da.templateText)!;
    const easy = plan.days.find((d) => d.id === 'easy')!;
    expect(easy.exercises[0]).toMatchObject({ reps: '30–40 min', minutes: 35 });
    expect(estimateMinutes(easy)).toBeGreaterThanOrEqual(40);
  });

  it('et løbepas logges som kondition med løbets forbrænding', () => {
    const plan = planFromTemplate('running', da.templateText)!;
    const day = plan.days.find((d) => d.id === 'intervals')!;
    const active = startActive(day, new Map(), 0);
    expect(active.exercises[0].timed).toBe(true);
    active.exercises.forEach((e) => e.sets.forEach((s) => (s.done = true)));
    const workout = finishActive(active, 30 * 60000)!;
    expect(workout).toMatchObject({ type: 'cardio', met: 9, minutes: 30 });
  });

  it('CrossFit er en sport, man kan vælge', () => {
    expect(SPORTS).toContain('crossfit');
    expect(templatesForSport('crossfit')[0].days.length).toBe(3);
  });
});
