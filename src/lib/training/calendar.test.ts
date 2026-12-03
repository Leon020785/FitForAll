import { addDays, monthGrid, monthRange, weeksIn } from './calendar';

describe('monthGrid', () => {
  it('starter ugen mandag', () => {
    // 1. december 2026 er en tirsdag.
    const weeks = monthGrid(2026, 11);
    expect(weeks[0][0]).toBeNull();
    expect(weeks[0][1]).toEqual({ date: '2026-12-01', day: 1 });
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });
  it('håndterer februar i skudår', () => {
    expect(monthGrid(2028, 1).flat().filter(Boolean)).toHaveLength(29);
  });
});

describe('datoer', () => {
  it('monthRange giver første og sidste dag', () => {
    expect(monthRange(2026, 1)).toEqual({ from: '2026-02-01', to: '2026-02-28' });
  });
  it('addDays går hen over månedsskift', () => {
    expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28');
  });
  it('weeksIn regner uger', () => {
    expect(weeksIn('2026-12-01', '2026-12-14')).toBe(2);
    expect(weeksIn('2026-12-01', '2026-12-01')).toBe(1);
  });
});
