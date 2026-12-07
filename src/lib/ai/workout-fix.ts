/**
 * Coachen retter en træning, brugeren har registreret forkert (fx glemt at stoppe uret).
 * Coachen skriver [[workout-fix:id|minutter]]; appen viser en knap, og intet ændres uden tryk.
 */
import type { WorkoutEntry } from '../training/training';

export interface WorkoutFix {
  id: string;
  minutes: number;
}

const TAG = /\[\[workout-fix:([A-Za-z0-9_-]{1,64})\|(\d{1,3})\]\]/g;
export const MAX_WORKOUT_MIN = 600;

export function extractWorkoutFixes(text: string, known: readonly string[]): { text: string; fixes: WorkoutFix[] } {
  const fixes: WorkoutFix[] = [];
  const clean = text.replace(TAG, (_m, id: string, min: string) => {
    const minutes = Number(min);
    // Kun træninger, appen faktisk har givet coachen – og en fornuftig varighed.
    if (known.includes(id) && minutes >= 1 && minutes <= MAX_WORKOUT_MIN && !fixes.some((f) => f.id === id))
      fixes.push({ id, minutes });
    return '';
  });
  return { text: clean.replace(/[ \t]+\n/g, '\n').trim(), fixes };
}

/** Ny varighed; forbrændingen skaleres med (samme MET og vægt som ved gem). */
export function applyWorkoutFix(entry: WorkoutEntry, minutes: number): WorkoutEntry {
  const kcal = entry.kcal === null || entry.minutes <= 0 ? entry.kcal : Math.round((entry.kcal * minutes) / entry.minutes);
  return { ...entry, minutes, kcal };
}

/** Regler og listen over de seneste træninger med id, så coachen kan pege på den rigtige. */
export function workoutFixPrompt(entries: readonly WorkoutEntry[]): string[] {
  if (entries.length === 0) return [];
  return [
    'Rettelser: siger brugeren, at en træning er registreret forkert (fx "jeg glemte at stoppe uret, det var kun 70 min"), så find den i listen og skriv [[workout-fix:id|minutter]] på en linje for sig sidst i svaret. Appen viser en knap, så brugeren selv godkender – sig aldrig, at du allerede har rettet den. Er du i tvivl om, hvilken træning det er, så spørg. Skal en træning helt væk (fx registreret to gange), så brug [[workout-delete:id]] – aldrig 0 minutter.',
    'Brugerens seneste træninger (id · dato · navn · minutter):',
    ...entries.slice(-15).map((e) => `- ${e.id} · ${e.date} ${e.time} · ${e.name} · ${e.minutes} min`),
  ];
}
