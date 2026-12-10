import { weekBars, weekProgress } from './week-status';

describe('weekBars', () => {
  // 10. december 2026 er en torsdag.
  const bars = weekBars('2026-12-10', [
    { date: '2026-12-07', minutes: 45 },
    { date: '2026-12-09', minutes: 30 },
    { date: '2026-12-09', minutes: 20 },
    { date: '2026-12-01', minutes: 90 },
  ]);

  it('giver mandag til søndag med minutter pr. dag', () => {
    expect(bars.map((b) => b.date)).toEqual([
      '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13',
    ]);
    expect(bars.map((b) => b.minutes)).toEqual([45, 0, 50, 0, 0, 0, 0]);
    expect(bars[3].today).toBe(true);
    expect(bars[4].future).toBe(true);
  });

  it('regner fremskridt mod ugemålet', () => {
    expect(weekProgress(bars, 150)).toEqual({ minutes: 95, share: 95 / 150, reached: false, activeDays: 2 });
    expect(weekProgress(bars, 60).reached).toBe(true);
  });
});
