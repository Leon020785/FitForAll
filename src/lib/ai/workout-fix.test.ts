import { applyWorkoutFix, extractWorkoutFixes, workoutFixPrompt } from './workout-fix';
import type { WorkoutEntry } from '../training/training';

const entry = {
  id: 'w1',
  date: '2026-12-07',
  time: '10:00',
  name: 'Pull',
  type: 'strength',
  minutes: 210,
  met: 5,
  kcal: 1050,
  source: 'plan',
  planDayId: 'd1',
  exercises: [],
} as WorkoutEntry;

describe('extractWorkoutFixes', () => {
  it('finder rettelsen og fjerner koden', () => {
    const r = extractWorkoutFixes('Pull varede 70 min.\n[[workout-fix:w1|70]]', ['w1']);
    expect(r.text).toBe('Pull varede 70 min.');
    expect(r.fixes).toEqual([{ id: 'w1', minutes: 70 }]);
  });
  it('ignorerer ukendte id og urimelige tider', () => {
    expect(extractWorkoutFixes('[[workout-fix:x9|70]]', ['w1']).fixes).toEqual([]);
    expect(extractWorkoutFixes('[[workout-fix:w1|0]]', ['w1']).fixes).toEqual([]);
    expect(extractWorkoutFixes('[[workout-fix:w1|999]]', ['w1']).fixes).toEqual([]);
  });
});

describe('applyWorkoutFix', () => {
  it('skalerer forbrændingen med tiden', () => {
    expect(applyWorkoutFix(entry, 70)).toMatchObject({ minutes: 70, kcal: 350 });
    expect(applyWorkoutFix({ ...entry, kcal: null }, 70).kcal).toBeNull();
  });
});

describe('workoutFixPrompt', () => {
  it('lister træninger med id', () => {
    expect(workoutFixPrompt([entry]).join('\n')).toContain('w1 · 2026-12-07 10:00 · Pull · 210 min');
    expect(workoutFixPrompt([])).toEqual([]);
  });
});
