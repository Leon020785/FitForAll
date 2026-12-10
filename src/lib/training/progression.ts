/**
 * Fremgang fra gang til gang (progressiv overbelastning = lidt mere vægt eller flere gentagelser).
 * Metode: dobbelt progression. Først flere gentagelser i intervallet (fx 8–10);
 * når alle sæt rammer toppen, øges vægten med ca. 2–10 % (ACSM 2009: når man kan lave
 * 1–2 gentagelser mere end målet). Ren logik uden telefon.
 */
import type { StrengthSet } from './training';

export interface RepRange {
  min: number;
  max: number;
}

/** "8–10" → 8–10, "10" → 10–10, "30 sek" → null. */
export function parseRepRange(text: string): RepRange | null {
  const m = /^\s*(\d+)\s*(?:[-–—]\s*(\d+))?\s*$/.exec(text);
  if (!m) return null;
  const a = Number(m[1]);
  const b = m[2] ? Number(m[2]) : a;
  return a > 0 && b >= a ? { min: a, max: b } : null;
}

/** Næste vægt: ca. 5 % op, afrundet til 2,5 kg (1 kg under 20 kg, fx håndvægte). Altid mindst ét trin op. */
export function nextWeight(kg: number): number {
  const step = kg < 20 ? 1 : 2.5;
  const raw = kg * 1.05;
  const rounded = Math.round(raw / step) * step;
  return Math.max(kg + step, rounded);
}

export type Suggestion =
  | { kind: 'addWeight'; kg: number; reps: number }
  | { kind: 'addReps'; kg: number; reps: number }
  | { kind: 'repeat'; kg: number; reps: number }
  | { kind: 'addRepsBodyweight'; reps: number };

/** Forslag til i dag ud fra sidste gang og planens interval. null = ingen data. */
export function suggestToday(previous: readonly StrengthSet[] | undefined, target: string): Suggestion | null {
  if (!previous || previous.length === 0) return null;
  const range = parseRepRange(target);
  const kg = Math.max(...previous.map((s) => s.kg));
  const working = previous.filter((s) => s.kg === kg);
  const minReps = Math.min(...working.map((s) => s.reps));
  if (kg <= 0) return { kind: 'addRepsBodyweight', reps: minReps + 1 };
  if (!range) return { kind: 'addReps', kg, reps: minReps + 1 };
  if (minReps >= range.max) return { kind: 'addWeight', kg: nextWeight(kg), reps: range.min };
  if (minReps < range.min) return { kind: 'repeat', kg, reps: range.min };
  return { kind: 'addReps', kg, reps: Math.min(range.max, minReps + 1) };
}

export type SetResult = 'better' | 'same' | 'lower';

/** Sammenligner et færdigt sæt med samme sæt sidst. Mere vægt, eller samme vægt og flere gentagelser = bedre. */
export function compareSet(now: StrengthSet, before: StrengthSet | undefined): SetResult | null {
  if (!before) return null;
  if (now.kg > before.kg || (now.kg === before.kg && now.reps > before.reps)) return 'better';
  if (now.kg === before.kg && now.reps === before.reps) return 'same';
  return 'lower';
}

/* ---------- Forslag efter mål ---------- */

/** Hvad brugeren træner efter i dag. */
export type LiftGoal = 'strength' | 'muscle' | 'endurance';
export const LIFT_GOALS: LiftGoal[] = ['strength', 'muscle', 'endurance'];

/**
 * Gentagelser pr. mål.
 * Styrke: tung vægt (ACSM 2026: ≥80 % af 1RM ≈ højst ca. 6–8 gentagelser) → 4–6.
 * Muskler: klassisk 8–12 (ACSM 2009). Udholdenhed: 40–60 % af 1RM, over 15 gentagelser, under 90 sek. pause (ACSM 2009) → 15–20.
 */
export const GOAL_RANGE: Record<LiftGoal, RepRange> = {
  strength: { min: 4, max: 6 },
  muscle: { min: 8, max: 12 },
  endurance: { min: 15, max: 20 },
};

/** Planens mål → dagens mål. Andre mål (vægttab, form, sundhed) følger planens egne gentagelser. */
export function goalFromPlan(goal: string | undefined): LiftGoal | null {
  return goal === 'strength' ? 'strength' : goal === 'muscle' ? 'muscle' : null;
}

/** Anslået max for én gentagelse (Epleys formel). Grov ved mange gentagelser, derfor kun som "ca.". */
export function estimate1RM(kg: number, reps: number): number {
  return reps <= 1 ? kg : kg * (1 + reps / 30);
}

/** Vægt til et antal gentagelser ud fra anslået max, rundet ned til 2,5 kg (1 kg under 20 kg). */
export function weightForReps(oneRm: number, reps: number): number {
  const raw = oneRm / (1 + reps / 30);
  const step = raw < 20 ? 1 : 2.5;
  return Math.max(step, Math.floor(raw / step) * step);
}

export type GoalSuggestion = Suggestion | { kind: 'switch'; kg: number; reps: number };

/**
 * Forslag til i dag ud fra sidste gang og målet. Lå sidste gang i målets interval: dobbelt progression.
 * Lå den uden for (fx 12 gentagelser, men målet er styrke): ny vægt regnet om fra anslået max.
 * Uden mål bruges planens gentagelser som før.
 */
export function suggestForGoal(previous: readonly StrengthSet[] | undefined, target: string, goal: LiftGoal | null): GoalSuggestion | null {
  if (!goal) return suggestToday(previous, target);
  if (!previous || previous.length === 0) return null;
  const range = GOAL_RANGE[goal];
  const rangeText = `${range.min}-${range.max}`;
  const kg = Math.max(...previous.map((s) => s.kg));
  const working = previous.filter((s) => s.kg === kg);
  const minReps = Math.min(...working.map((s) => s.reps));
  if (kg <= 0) return suggestToday(previous, rangeText);
  // Inden for (eller lige omkring) intervallet: normal fremgang.
  if (minReps >= range.min - 1 && minReps <= range.max) return suggestToday(previous, rangeText);
  // Klarede flere end toppen: tungere til toppen af intervallet. Færre end bunden: lettere til bunden.
  const reps = minReps > range.max ? range.max : range.min;
  const next = weightForReps(estimate1RM(kg, minReps), reps);
  if (next === kg) return { kind: 'repeat', kg, reps };
  return { kind: 'switch', kg: next, reps };
}
