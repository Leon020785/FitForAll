import { dayFill, parseWeekdays, plannedSessions, weekdayOf } from './schedule';

describe('schedule', () => {
  it('læser ugedage sikkert', () => {
    expect(parseWeekdays('[4,0,2,2,9]')).toEqual([0, 2, 4]);
    expect(parseWeekdays('nej')).toEqual([]);
  });

  it('kender ugedagen (mandag = 0)', () => {
    expect(weekdayOf('2026-12-10')).toBe(3); // torsdag
    expect(weekdayOf('2026-12-14')).toBe(0); // mandag
  });

  it('fordeler passene på de valgte dage, på tur', () => {
    // Ma, On, Fr fra torsdag 10/12 til og med fredag 18/12.
    const plan = plannedSessions('2026-12-10', '2026-12-18', [0, 2, 4], ['push', 'pull', 'legs'], 1);
    expect([...plan.entries()]).toEqual([
      ['2026-12-11', 'pull'],
      ['2026-12-14', 'legs'],
      ['2026-12-16', 'push'],
      ['2026-12-18', 'pull'],
    ]);
  });

  it('springer i dag over, når dagens pas er taget', () => {
    const plan = plannedSessions('2026-12-14', '2026-12-16', [0, 2], ['a', 'b'], 0, true);
    expect([...plan.keys()]).toEqual(['2026-12-16']);
  });

  it('fylder ringen efter minutter', () => {
    expect(dayFill(0, 50)).toBe(0);
    expect(dayFill(25, 50)).toBe(0.5);
    expect(dayFill(90, 50)).toBe(1);
  });
});
