import { athleteStats, daysAgo, matchesSport, topLifts } from './athlete';
import type { WorkoutEntry } from './training/training';

const w = (over: Partial<WorkoutEntry>): WorkoutEntry => ({
  id: Math.random().toString(),
  name: 'Pas',
  type: 'strength',
  minutes: 45,
  met: 5,
  exercises: [],
  date: '2026-12-01',
  time: '18:00',
  kcal: null,
  source: 'manual',
  planDayId: null,
  ...over,
});

describe('daysAgo', () => {
  it('går over månedsskift', () => {
    expect(daysAgo('2026-12-08', 30)).toBe('2026-11-08');
    expect(daysAgo('2026-03-01', 1)).toBe('2026-02-28');
  });
});

describe('topLifts', () => {
  it('finder tungeste sæt pr. øvelse uanset store/små bogstaver', () => {
    const lifts = topLifts([
      w({ exercises: [{ name: 'Squat', sets: [{ reps: 5, kg: 80 }, { reps: 3, kg: 90 }] }, { name: 'Bænkpres', sets: [{ reps: 5, kg: 60 }] }] }),
      w({ exercises: [{ name: 'squat ', sets: [{ reps: 1, kg: 100 }] }, { name: 'Planke', sets: [{ reps: 1, kg: 0 }] }] }),
    ]);
    expect(lifts).toEqual([{ name: 'Squat', kg: 100 }, { name: 'Bænkpres', kg: 60 }]);
  });
});

describe('matchesSport', () => {
  it('matcher navn og nøgleord', () => {
    expect(matchesSport({ name: 'Svømning' }, ['svømning', 'swim'])).toBe(true);
    expect(matchesSport({ name: 'Morning swim 1500 m' }, ['svømning', 'swim'])).toBe(true);
    expect(matchesSport({ name: 'Løb' }, ['svømning', 'swim', ''])).toBe(false);
  });
});

describe('athleteStats', () => {
  const base = { today: '2026-12-08', activities: [], records: [], names: [] as string[] };

  it('løb: rekorder og km de seneste 30 dage', () => {
    const stats = athleteStats({
      ...base,
      sport: 'running',
      workouts: [],
      records: [{ key: 'run5k', value: 1500, unit: 'seconds', activityId: 'a', date: '2026-12-01' }],
      activities: [
        { id: 'a', kind: 'run', date: '2026-12-01', distanceM: 5200, climbM: 0, splits: [] },
        { id: 'b', kind: 'run', date: '2026-10-01', distanceM: 9000, climbM: 0, splits: [] },
        { id: 'c', kind: 'ride', date: '2026-12-02', distanceM: 20000, climbM: 0, splits: [] },
      ],
    });
    expect(stats.map((s) => s.kind)).toEqual(['record', 'km30']);
    expect(stats[1]).toEqual({ kind: 'km30', meters: 5200 });
  });

  it('styrke: tunge løft og antal pas', () => {
    const stats = athleteStats({
      ...base,
      sport: 'strength',
      workouts: [w({ exercises: [{ name: 'Dødløft', sets: [{ reps: 3, kg: 120 }] }] }), w({ date: '2026-09-01', type: 'cardio', name: 'Løb' })],
    });
    expect(stats).toEqual([{ kind: 'lift', name: 'Dødløft', kg: 120 }, { kind: 'sessions30', count: 1 }]);
  });

  it('svømning: pas og minutter, ellers tom', () => {
    const names = ['svømning', 'swim'];
    expect(athleteStats({ ...base, sport: 'swimming', names, workouts: [] })).toEqual([]);
    const stats = athleteStats({ ...base, sport: 'swimming', names, workouts: [w({ name: 'Svømning', type: 'sport', minutes: 40 }), w({ name: 'Svømning', type: 'sport', minutes: 30, date: '2026-12-05' })] });
    expect(stats).toEqual([{ kind: 'sessions30', count: 2 }, { kind: 'minutes30', minutes: 70 }]);
  });
});
