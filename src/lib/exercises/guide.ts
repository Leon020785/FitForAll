/**
 * Guide til en øvelse på brugerens sprog: korte trin og typiske fejl.
 * Laves af brugerens egen AI første gang og gemmes, så den ikke koster noget næste gang.
 */
import { getReplyLanguage } from '../ai/language';
import { extractJson } from '../meal-plan/parse';
import type { LibraryExercise } from './library';

export interface ExerciseGuide {
  steps: string[];
  avoid: string[];
}

const list = (v: unknown, max: number, maxLen: number): string[] =>
  Array.isArray(v)
    ? v
        .filter((s): s is string => typeof s === 'string' && s.trim() !== '')
        .slice(0, max)
        .map((s) => s.trim().slice(0, maxLen))
    : [];

/** Nøgle i lageret: én guide pr. sprog og øvelse. */
export function guideKey(language: string, exercise: string): string {
  return `guide:${language}:${exercise.trim().toLowerCase()}`;
}

export function buildGuideRequest(name: string, library: LibraryExercise | null): { system: string; user: string } {
  const language = getReplyLanguage();
  return {
    system: [
      'Du er en erfaren personlig træner. Forklar en styrkeøvelse kort og sikkert for en almindelig motionist.',
      `Skriv på ${language}. Hvert trin er én kort sætning. Ingen medicinske løfter.`,
      'Svar KUN med JSON: {"steps":["3–5 trin fra start til slut"],"avoid":["2–3 typiske fejl"]}',
    ].join('\n'),
    user: [
      `Øvelse: ${name}`,
      library ? `Engelsk navn: ${library.name}. Udstyr: ${library.equipment}.` : '',
      library ? `Engelsk vejledning (kan bruges som udgangspunkt): ${library.instructions.join(' ')}` : '',
    ]
      .filter(Boolean)
      .join('\n'),
  };
}

/** Læser guiden fra AI-svaret. Giver null, hvis der ikke er nogen trin. */
export function parseGuide(raw: unknown): ExerciseGuide | null {
  let value = raw;
  if (typeof raw === 'string') {
    try {
      value = extractJson(raw);
    } catch {
      return null;
    }
  }
  if (typeof value !== 'object' || value === null) return null;
  const o = value as Record<string, unknown>;
  const steps = list(o.steps, 6, 200);
  if (steps.length === 0) return null;
  return { steps, avoid: list(o.avoid, 4, 160) };
}
