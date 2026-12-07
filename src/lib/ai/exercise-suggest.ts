/**
 * Coachen foreslår en øvelse, brugeren kan tilføje med ét tryk:
 * til træningen, der er i gang, eller til et pas i planen. Intet ændres uden tryk.
 */
import { findExercise } from '../exercises/library';
import type { PlanExercise, TrainingPlan } from '../training/plan';

export interface ExerciseSuggestion {
  name: string;
  sets: number;
  reps: string;
}

const TAG = /\[\[exercise:([^|\]]+)\|(\d{1,2})\|([^|\]]{1,20})\]\]/g;

export function extractExerciseTags(text: string): { text: string; suggestions: ExerciseSuggestion[] } {
  const suggestions: ExerciseSuggestion[] = [];
  const clean = text.replace(TAG, (_m, name: string, sets: string, reps: string) => {
    const n = name.replace(/\s+/g, ' ').trim().slice(0, 60);
    const s = Math.min(10, Math.max(1, Number(sets)));
    if (n && suggestions.length < 3) suggestions.push({ name: n, sets: s, reps: reps.trim() });
    return '';
  });
  return { text: clean.replace(/[ \t]+\n/g, '\n').trim(), suggestions };
}

/** Lægger øvelsen sidst i et pas. Findes den i øvelsesbiblioteket, kobles guiden på. */
export function addToPlanDay(plan: TrainingPlan, dayId: string, s: ExerciseSuggestion): TrainingPlan {
  const lib = findExercise(s.name);
  const exercise: PlanExercise = { name: s.name, sets: s.sets, reps: s.reps, restSec: 90, ...(lib ? { ref: lib.id, en: lib.name } : {}) };
  return { ...plan, days: plan.days.map((d) => (d.id === dayId ? { ...d, exercises: [...d.exercises, exercise] } : d)) };
}

/** Regler til coachen. activeName = passet, der er i gang (eller null). */
export function exerciseSuggestPrompt(activeName: string | null, dayNames: string[]): string[] {
  return [
    'Øvelser: vil brugeren træne en bestemt maskine eller øvelse (fx "jeg vil træne den her maskine" eller "tilføj pull-ups"), så foreslå den med sæt og gentagelser og skriv [[exercise:navn|sæt|gentagelser]] på en linje for sig sidst i svaret (fx [[exercise:Lat pulldown|3|8-10]]). Højst 3. Appen viser knapper, så brugeren selv vælger, hvor den skal hen – sig aldrig, at du allerede har tilføjet den.',
    activeName ? `Brugeren er i gang med træningen "${activeName}" lige nu – øvelsen kan lægges direkte ind i den.` : 'Brugeren er ikke i gang med en træning lige nu.',
    dayNames.length > 0 ? `Pas i træningsplanen: ${dayNames.join(', ')}.` : 'Brugeren har ingen træningsplan.',
  ];
}
