/**
 * Stykkerne i makro-ringen: protein, kulhydrat og fedt efter hinanden.
 * Ringen er fuld ved dagens mål. Spiser man mere end målet, fyldes hele ringen,
 * og stykkerne deles efter det, man har spist.
 */
import { gramsOf, KCAL_PER_G, MACROS, type Macro, type MacroGrams } from './macros';

export interface RingSegment {
  macro: Macro;
  /** Start og længde som andel af hele ringen (0–1). */
  start: number;
  length: number;
}

/** Lille mellemrum mellem stykkerne (andel af ringen). */
export const RING_GAP = 0.012;

export function ringSegments(eaten: MacroGrams & { kcal: number }, targetKcal: number | null): RingSegment[] {
  const kcal = MACROS.map((m) => gramsOf(eaten, m) * KCAL_PER_G[m]);
  const macroTotal = kcal.reduce((a, b) => a + b, 0);
  if (macroTotal <= 0) return [];
  // Hvor meget af ringen der er fyldt: spist i forhold til målet (højst hele ringen).
  const total = Math.max(eaten.kcal, macroTotal);
  const filled = targetKcal && targetKcal > 0 ? Math.min(1, total / targetKcal) : 1;
  const segs: RingSegment[] = [];
  let start = 0;
  MACROS.forEach((m, i) => {
    const share = (kcal[i] / macroTotal) * filled;
    if (share <= 0) return;
    // Mellemrum kun mellem stykker, og aldrig så stort at et lille stykke forsvinder.
    const gap = Math.min(RING_GAP, share / 3);
    segs.push({ macro: m, start, length: Math.max(0.002, share - gap) });
    start += share;
  });
  return segs;
}
