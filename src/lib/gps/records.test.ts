import { bestWindow, computeRecords, recordsSetBy, type RecordActivity } from './records';
import type { Split } from './track';

const splits = (secs: number[], tailM = 0): Split[] => [
  ...secs.map((s, i) => ({ km: i + 1, meters: 1000, seconds: s })),
  ...(tailM ? [{ km: secs.length + 1, meters: tailM, seconds: 60 }] : []),
];

const run = (id: string, date: string, secs: number[], climbM = 0): RecordActivity => ({
  id,
  kind: 'run',
  date,
  distanceM: secs.length * 1000,
  climbM,
  splits: splits(secs),
});

describe('rekorder', () => {
  it('finder de hurtigste sammenhængende km', () => {
    expect(bestWindow(splits([320, 300, 290, 310, 330, 305]), 1)).toBe(290);
    expect(bestWindow(splits([320, 300, 290, 310, 330, 305]), 5)).toBe(1535);
    expect(bestWindow(splits([300, 300]), 5)).toBeNull();
    // Del-km tæller ikke med.
    expect(bestWindow(splits([300], 800), 1)).toBe(300);
  });

  it('beregner løb, distance og stigning', () => {
    const recs = computeRecords([
      run('a', '2026-12-01', [330, 330, 330, 330, 330]),
      run('b', '2026-12-03', [300, 310, 305, 300, 299, 320, 330], 45),
      { id: 'c', kind: 'ride', date: '2026-12-04', distanceM: 25_000, climbM: 5, splits: splits(Array(25).fill(120)) },
    ]);
    const get = (k: string) => recs.find((r) => r.key === k);
    expect(get('run1k')).toMatchObject({ value: 299, activityId: 'b' });
    expect(get('run5k')).toMatchObject({ value: 1514, activityId: 'b' });
    expect(get('runLongest')).toMatchObject({ value: 7000, activityId: 'b' });
    expect(get('ride10k')).toMatchObject({ value: 1200, activityId: 'c' });
    expect(get('mostClimb')).toMatchObject({ value: 45, activityId: 'b' });
    expect(get('run10k')).toBeUndefined();
  });

  it('en tur sætter kun rekord, hvis den er bedre end alle før', () => {
    const list = [run('a', '2026-12-01', [300, 300]), run('b', '2026-12-02', [300, 300]), run('c', '2026-12-03', [290, 310, 300])];
    expect(recordsSetBy('a', list).map((r) => r.key)).toEqual(['run1k', 'runLongest']);
    expect(recordsSetBy('b', list)).toEqual([]);
    expect(recordsSetBy('c', list).map((r) => r.key)).toEqual(['run1k', 'runLongest']);
  });
});
