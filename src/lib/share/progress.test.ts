import { compareReports } from './progress';
import type { ClientReport } from './report';

const base = (days: number, over: Partial<ClientReport>): ClientReport => ({
  clientId: 'a',
  name: 'Sara',
  createdDate: '2026-12-06',
  days,
  parts: [],
  ...over,
});

describe('udvikling mellem rapporter', () => {
  it('regner pr. uge, så forskellige perioder kan sammenlignes', () => {
    const before = base(14, { activity: { activeDays: 6, minutes: 360, kcal: 2000, sessions: 6, byType: {} } });
    const after = base(7, { activity: { activeDays: 4, minutes: 240, kcal: 1400, sessions: 4, byType: {} } });
    const rows = compareReports(before, after);
    const minutes = rows.find((r) => r.key === 'minutes')!;
    expect(minutes).toMatchObject({ before: 180, after: 240, direction: 'better' });
    expect(rows.find((r) => r.key === 'sessions')!.direction).toBe('better');
  });

  it('hurtigere tempo og tungere løft er bedre; vægt vurderes ikke', () => {
    const before = base(7, {
      trips: { list: [{ date: '2026-11-29', kind: 'run', distanceM: 5000, movingSec: 1650, climbM: 0 }], records: [] },
      training: { planName: null, workouts: [{ date: '2026-11-28', name: 'A', type: 'strength', minutes: 50, kcal: 200, exercises: [{ name: 'Squat', sets: [[5, 80]] }] }] },
      body: { weightKg: 70, ageYears: 30, heightCm: 170, sex: 'female' },
    });
    const after = base(7, {
      trips: { list: [{ date: '2026-12-05', kind: 'run', distanceM: 5000, movingSec: 1550, climbM: 0 }], records: [] },
      training: { planName: null, workouts: [{ date: '2026-12-04', name: 'A', type: 'strength', minutes: 50, kcal: 200, exercises: [{ name: 'squat', sets: [[5, 87.5]] }] }] },
      body: { weightKg: 68, ageYears: 30, heightCm: 170, sex: 'female' },
    });
    const rows = compareReports(before, after);
    expect(rows.find((r) => r.key === 'pace')!.direction).toBe('better');
    expect(rows.find((r) => r.key === 'strength')).toMatchObject({ direction: 'better', detail: { exercise: 'squat', kg: 7.5 } });
    expect(rows.find((r) => r.key === 'weight')!.direction).toBe('neutral');
  });

  it('små udsving tæller som uændret, og manglende data giver ingen rækker', () => {
    const a = base(7, { activity: { activeDays: 3, minutes: 150, kcal: 900, sessions: 3, byType: {} } });
    const b = base(7, { activity: { activeDays: 3, minutes: 153, kcal: 905, sessions: 3, byType: {} } });
    expect(compareReports(a, b).every((r) => r.direction === 'same')).toBe(true);
    expect(compareReports(base(7, {}), base(7, {}))).toEqual([]);
  });
});
