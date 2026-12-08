import type { ActiveWorkout } from './active';
import { nextExercise, workoutLiveProps } from './live-activity';

jest.mock('react-native', () => ({ Platform: { OS: 'web' } }));

const active = {
  planDayId: 'a',
  dayName: 'Overkrop',
  startedAt: 1000,
  exercises: [
    { name: 'Bænkpres', restSec: 90, sets: [{ reps: '8', kg: '60', done: true }, { reps: '8', kg: '60', done: true }] },
    { name: 'Roning', restSec: 90, sets: [{ reps: '10', kg: '40', done: false }, { reps: '10', kg: '40', done: false }] },
  ],
} as unknown as ActiveWorkout;

const labels = { setsLabel: 'sæt', restLabel: 'Pause', next: (n: string) => `Næste: ${n}` };

describe('workout live activity', () => {
  it('finder næste øvelse med et sæt, der ikke er klaret', () => {
    expect(nextExercise(active)).toBe('Roning');
  });

  it('viser sæt, næste øvelse og pause', () => {
    const p = workoutLiveProps(active, { startMs: 5000, endMs: 95000 }, labels);
    expect(p).toMatchObject({ title: 'Overkrop', startMs: 1000, sets: '2/4', next: 'Næste: Roning', restStartMs: 5000, restEndMs: 95000 });
  });

  it('ingen pause, når der ikke hviles', () => {
    const p = workoutLiveProps(active, null, labels);
    expect(p.restEndMs).toBe(p.restStartMs);
  });
});
