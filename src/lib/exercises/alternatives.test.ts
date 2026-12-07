import { alternativesFor } from './alternatives';
import { allExercises, getExercise } from './library';

describe('alternativesFor', () => {
  const pulldown = allExercises().find((e) => /^Wide-Grip Lat Pulldown$/i.test(e.name)) ?? allExercises().find((e) => /lat pulldown/i.test(e.name))!;
  const alts = alternativesFor(pulldown);

  it('finder øvelser til de samme muskler', () => {
    expect(alts.length).toBeGreaterThan(2);
    alts.forEach((a) => expect([...a.primary].sort()).toEqual([...pulldown.primary].sort()));
    expect(alts.map((a) => a.id)).not.toContain(pulldown.id);
  });
  it('viser forskelligt udstyr (fx pull-ups med kropsvægt)', () => {
    expect(new Set(alts.map((a) => a.equipment)).size).toBeGreaterThan(1);
    expect(alts.some((a) => a.equipment === 'body only')).toBe(true);
  });
  it('højst 6 og højst 2 pr. udstyr', () => {
    expect(alts.length).toBeLessThanOrEqual(6);
    const count: Record<string, number> = {};
    alts.forEach((a) => (count[a.equipment] = (count[a.equipment] ?? 0) + 1));
    Object.values(count).forEach((n) => expect(n).toBeLessThanOrEqual(2));
  });
  it('tom liste uden muskler', () => {
    const ex = getExercise(pulldown.id)!;
    expect(alternativesFor({ ...ex, primary: [] })).toEqual([]);
  });
});
