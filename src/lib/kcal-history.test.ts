import { lastWeek, parseKcalHistory, withDay } from './kcal-history';

describe('kcal-history', () => {
  it('læser kun gyldige dage', () => {
    expect(parseKcalHistory('{"2026-12-01":1800,"x":3,"2026-12-02":-5}')).toEqual({ '2026-12-01': 1800 });
    expect(parseKcalHistory('ikke json')).toEqual({});
    expect(parseKcalHistory(null)).toEqual({});
  });

  it('gemmer dagens tal og glemmer gamle dage', () => {
    const h = withDay({ '2026-09-01': 2000, '2026-12-09': 1900 }, '2026-12-10', 1500.4);
    expect(h).toEqual({ '2026-12-09': 1900, '2026-12-10': 1500 });
  });

  it('giver de sidste 7 dage med huller', () => {
    const w = lastWeek({ '2026-12-10': 1500, '2026-12-08': 2100 }, '2026-12-10');
    expect(w.map((d) => d.kcal)).toEqual([null, null, null, null, 2100, null, 1500]);
    expect(w[0].date).toBe('2026-12-04');
  });
});
