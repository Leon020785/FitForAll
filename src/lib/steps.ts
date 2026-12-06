/**
 * Skridttæller → ekstra forbrænding. Ren logik uden telefon-afhængigheder.
 *
 * Profilens "hverdagsaktivitet" tæller allerede almindelig gang med. Derfor tæller kun
 * skridt OVER det normale for aktivitetsniveauet – ellers bliver forbrændingen talt to gange.
 * Ture optaget med GPS trækkes også fra, fordi de allerede står i træningsloggen.
 * Alle tal er skøn.
 */
import type { ActivityLevel } from './energy';

/** Skridt, som profilens aktivitetsniveau allerede regner med (skøn). */
export const BASELINE_STEPS: Record<ActivityLevel, number> = {
  sedentary: 3000,
  light: 5000,
  moderate: 7500,
  active: 10000,
  veryActive: 12500,
};

/** Ca. 0,035 kcal pr. skridt ved 70 kg (almindelig gang). */
export function kcalPerStep(weightKg: number): number {
  return weightKg * 0.0005;
}

/** Skridt under GPS-ture: løb (MET ≥ 7) ca. 160/min, gang ca. 100/min. */
export function gpsStepsEstimate(entries: { source: string; minutes: number; met: number }[]): number {
  return entries
    .filter((e) => e.source === 'gps')
    .reduce((sum, e) => sum + e.minutes * (e.met >= 7 ? 160 : 100), 0);
}

export function extraStepKcal(input: { steps: number; weightKg: number | null; activity: ActivityLevel; gpsSteps: number }): number {
  if (!input.weightKg || input.steps <= 0) return 0;
  const extra = input.steps - input.gpsSteps - BASELINE_STEPS[input.activity];
  return extra > 0 ? Math.round(extra * kcalPerStep(input.weightKg)) : 0;
}
