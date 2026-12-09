/**
 * Vand: dagens mål og hvad der er drukket.
 * Mål = EFSA's tilstrækkelige indtag af drikkevæske (ca. 80 % af det samlede vand;
 * resten kommer fra maden). EFSA 2010, Scientific Opinion on Dietary Reference Values for water.
 */
import type { Sex } from './energy';

export const GLASS_ML = 250;
export const BOTTLE_ML = 500;
/** Uden profil: midt i de 1,5–2 liter, de fleste europæiske kostråd nævner. */
export const DEFAULT_WATER_GOAL_ML = 1800;

export function waterGoalMl(body: { sex: Sex; ageYears: number } | null): number {
  if (!body) return DEFAULT_WATER_GOAL_ML;
  const { sex, ageYears } = body;
  if (ageYears <= 8) return 1200;
  if (ageYears <= 13) return sex === 'male' ? 1600 : 1500;
  return sex === 'male' ? 2000 : 1600;
}

export const waterKey = (day: string) => `water:${day}`;

/** Gemte data er tekst; alt ugyldigt bliver 0. */
export function parseWaterMl(raw: string | null): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.min(Math.round(n), 20000) : 0;
}

/** Læg til eller træk fra – aldrig under 0. */
export function addWater(current: number, deltaMl: number): number {
  return Math.max(0, current + deltaMl);
}

/** "1,2" liter med én decimal i brugerens sprog. */
export function formatLiters(ml: number, locale?: string): string {
  return (ml / 1000).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export type WaterMood = 'dry' | 'low' | 'good' | 'full';

/** Vand-figurens humør efter hvor stor en del af målet, der er drukket (0–1). */
export function waterMood(progress: number): WaterMood {
  if (progress >= 1) return 'full';
  if (progress >= 0.6) return 'good';
  if (progress >= 0.25) return 'low';
  return 'dry';
}
