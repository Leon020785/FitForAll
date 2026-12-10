import type { RecordActivity } from '@/lib/gps/records';
import { paceOf, previousTrip, trend, volume } from './compare';

const trip = (id: string, kind: RecordActivity['kind'], distanceM: number, sec: number): RecordActivity => ({
  id,
  kind,
  date: '2026-12-01',
  distanceM,
  climbM: 0,
  splits: [{ meters: distanceM, seconds: sec } as RecordActivity['splits'][number]],
});

describe('compare', () => {
  it('giver bedre, samme eller lavere', () => {
    expect(trend(110, 100)).toBe('better');
    expect(trend(101, 100)).toBe('same');
    expect(trend(90, 100)).toBe('lower');
    // Tempo: lavere tal er hurtigere.
    expect(trend(300, 330, false)).toBe('better');
    expect(trend(5, 0)).toBe('better');
  });

  it('regner volumen for vægt og for kropsvægt', () => {
    expect(volume([{ reps: 5, kg: 100 }, { reps: 5, kg: 100 }])).toEqual({ value: 1000, unit: 'kg' });
    expect(volume([{ reps: 10, kg: 0 }, { reps: 8, kg: 0 }])).toEqual({ value: 18, unit: 'reps' });
  });

  it('finder sidste tur af samme slags', () => {
    const list = [trip('a', 'run', 5000, 1500), trip('b', 'ride', 20000, 2400), trip('c', 'run', 5200, 1500)];
    expect(previousTrip(list, 'c')?.id).toBe('a');
    expect(previousTrip(list, 'b')).toBeNull();
    expect(paceOf(list[0])).toBe(300);
  });
});
