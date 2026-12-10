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
