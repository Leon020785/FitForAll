import { extraStepKcal, gpsStepsEstimate } from './steps';

describe('skridt', () => {
  it('tæller kun skridt over hverdagens niveau', () => {
    expect(extraStepKcal({ steps: 4000, weightKg: 70, activity: 'light', gpsSteps: 0 })).toBe(0);
    // 10.000 − 5.000 = 5.000 ekstra × 0,035 = 175 kcal
    expect(extraStepKcal({ steps: 10000, weightKg: 70, activity: 'light', gpsSteps: 0 })).toBe(175);
  });

  it('trækker GPS-ture fra, så de ikke tælles to gange', () => {
    const gps = gpsStepsEstimate([
      { source: 'gps', minutes: 30, met: 3.5 },
      { source: 'manual', minutes: 60, met: 6 },
    ]);
    expect(gps).toBe(3000);
    expect(extraStepKcal({ steps: 10000, weightKg: 70, activity: 'light', gpsSteps: gps })).toBe(70);
  });

  it('giver 0 uden vægt', () => {
    expect(extraStepKcal({ steps: 20000, weightKg: null, activity: 'light', gpsSteps: 0 })).toBe(0);
  });
});
