import { lastWeeks, parseGoal, totalsByWeek, weekStart } from './goals';

describe('ugemål', () => {
  it('uger starter mandag', () => {
    expect(weekStart('2026-12-06')).toBe('2026-11-30'); // søndag → mandagen før
    expect(weekStart('2026-11-30')).toBe('2026-11-30');
    expect(lastWeeks('2026-12-06', 3)).toEqual(['2026-11-16', '2026-11-23', '2026-11-30']);
  });

  it('lægger km sammen for den rigtige slags tur', () => {
    const weeks = lastWeeks('2026-12-06', 2);
    const source = {
      trips: [
        { date: '2026-12-01', kind: 'run' as const, distanceM: 5200 },
        { date: '2026-12-05', kind: 'run' as const, distanceM: 7300 },
        { date: '2026-12-02', kind: 'ride' as const, distanceM: 30_000 },
        { date: '2026-11-24', kind: 'run' as const, distanceM: 4000 },
        { date: '2026-10-01', kind: 'run' as const, distanceM: 9000 },
      ],
      workouts: [
        { date: '2026-12-01', minutes: 30 },
        { date: '2026-12-03', minutes: 45 },
      ],
    };
    expect(totalsByWeek({ kind: 'run' }, source, weeks)).toEqual([4, 12.5]);
    expect(totalsByWeek({ kind: 'ride' }, source, weeks)).toEqual([0, 30]);
    expect(totalsByWeek({ kind: 'all' }, source, weeks)).toEqual([0, 75]);
  });

  it('læser kun gyldige mål', () => {
    expect(parseGoal('{"kind":"run","target":20}')).toEqual({ kind: 'run', target: 20 });
    expect(parseGoal('{"kind":"swim","target":20}')).toBeNull();
    expect(parseGoal('{"kind":"run","target":-1}')).toBeNull();
    expect(parseGoal('ødelagt')).toBeNull();
  });
});
