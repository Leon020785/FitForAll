/**
 * Igangværende træning: brugeren følger dagens pas, krydser sæt af og skriver kg.
 * Uret starter, når passet startes, og varigheden gemmes, når man trykker "Færdig".
 */
import type { PlanDay } from './plan';
import { suggestToday } from './progression';
import type { StrengthSet, Workout, WorkoutEntry, WorkoutType } from './training';

/** Styrketræning: MET-skøn mellem moderat og hård indsats (Compendium of Physical Activities). */
export const STRENGTH_MET = 5;

export interface ActiveSet {
  reps: string;
  kg: string;
  done: boolean;
}

export interface ActiveExercise {
  name: string;
  targetReps: string;
  restSec: number;
  note?: string;
  /** Fx "3×8 · 80 kg" fra sidste gang. */
  last?: string;
  /** Sættene fra sidste gang (til "Sidst" ved hvert sæt og forslag til i dag). */
  lastSets?: StrengthSet[];
  /** Tidsbaseret (fx løbetur): kun afkrydsning, ingen kg. */
  timed?: boolean;
  /** Id i øvelsesbiblioteket, når øvelsen er byttet til et alternativ. */
  ref?: string;
  sets: ActiveSet[];
}

export interface ActiveWorkout {
  planDayId: string;
  dayName: string;
  startedAt: number;
  exercises: ActiveExercise[];
  /** Fra passet i planen (fx løb). Mangler = styrketræning. */
  met?: number;
  type?: WorkoutType;
}

const key = (name: string) => name.trim().toLowerCase();

/** Seneste sæt pr. øvelse (nyeste træning vinder). history: ældste først. */
export function lastSetsByExercise(history: WorkoutEntry[]): Map<string, StrengthSet[]> {
  const map = new Map<string, StrengthSet[]>();
  for (const entry of history) {
    for (const ex of entry.exercises) if (ex.sets.length > 0) map.set(key(ex.name), ex.sets);
  }
  return map;
}

export function describeSets(sets: StrengthSet[]): string {
  const maxKg = Math.max(...sets.map((s) => s.kg));
  const reps = sets.map((s) => s.reps);
  const sameReps = reps.every((r) => r === reps[0]);
  const repsText = sameReps ? `${sets.length}×${reps[0]}` : reps.join('/');
  return maxKg > 0 ? `${repsText} · ${String(maxKg).replace('.', ',')} kg` : repsText;
}

/** Første tal i fx "8–10" → "8". Tekst som "30 sek" giver tom. */
function firstNumber(reps: string): string {
  const match = /^\d+/.exec(reps.trim());
  return match ? match[0] : '';
}

export function startActive(day: PlanDay, last: Map<string, StrengthSet[]>, now: number = Date.now()): ActiveWorkout {
  return {
    planDayId: day.id,
    dayName: day.name,
    startedAt: now,
    ...(day.met ? { met: day.met } : {}),
    ...(day.type ? { type: day.type } : {}),
    exercises: day.exercises.map((e) => {
      const previous = last.get(key(e.name));
      // Forslag til i dag (mere vægt eller flere gentagelser) – udfyldt på forhånd, kan rettes.
      const suggestion = e.minutes ? null : suggestToday(previous, e.reps);
      const suggestedKg = suggestion && suggestion.kind !== 'addRepsBodyweight' ? String(suggestion.kg).replace('.', ',') : null;
      return {
        name: e.name,
        targetReps: e.reps,
        restSec: e.restSec,
        ...(e.note ? { note: e.note } : {}),
        ...(previous ? { last: describeSets(previous), lastSets: previous } : {}),
        ...(e.minutes ? { timed: true } : {}),
        sets: Array.from({ length: e.sets }, (_, i) => ({
          reps: suggestion ? String(suggestion.reps) : firstNumber(e.reps),
          // Forslag: dagens vægt; ellers samme kg som sidst (samme sæt-nummer, ellers sidste sæt).
          kg: suggestedKg ?? (previous ? String(previous[Math.min(i, previous.length - 1)].kg).replace('.', ',') : ''),
          done: false,
        })),
      };
    }),
  };
}

const parseNumber = (text: string): number => Number(text.trim().replace(',', '.'));

export interface CustomExerciseInput {
  name: string;
  /** Tid (fx planke): kun afkrydsning. Ellers sæt med gentagelser og evt. kg (maskine eller kropsvægt). */
  timed: boolean;
  sets: number;
  /** Minutter pr. sæt, når timed. */
  minutes?: number;
  /** Mål for gentagelser, fx "8-10" (fra coachen). */
  reps?: string;
}

/**
 * Brugeren tilføjer selv en øvelse midt i passet (fx mave eller en maskine, der ikke er i planen).
 * Returnerer null, hvis navnet mangler. Gemmes i historikken som enhver anden øvelse.
 */
export function addCustomExercise(active: ActiveWorkout, input: CustomExerciseInput): ActiveWorkout | null {
  const name = input.name.trim().slice(0, 60);
  if (!name) return null;
  const sets = Math.min(10, Math.max(1, Math.round(input.sets) || 1));
  const minutes = Math.min(120, Math.max(1, Math.round(input.minutes ?? 1)));
  const exercise: ActiveExercise = input.timed
    ? {
        name,
        targetReps: `${minutes} min`,
        restSec: 60,
        timed: true,
        sets: Array.from({ length: sets }, () => ({ reps: String(minutes), kg: '', done: false })),
      }
    : {
        name,
        targetReps: (input.reps ?? '').trim().slice(0, 20),
        restSec: 90,
        sets: Array.from({ length: sets }, () => ({ reps: '', kg: '', done: false })),
      };
  return { ...active, exercises: [...active.exercises, exercise] };
}

/**
 * Byt en øvelse til et alternativ (fx når maskinen er optaget). Sæt, der allerede er lavet,
 * beholdes; kg ryddes på resten, fordi en anden øvelse sjældent tager samme vægt.
 */
export function swapExercise(active: ActiveWorkout, index: number, alt: { name: string; ref: string }): ActiveWorkout {
  const ex = active.exercises[index];
  if (!ex || ex.timed) return active;
  const swapped: ActiveExercise = {
    ...ex,
    name: alt.name.slice(0, 60),
    ref: alt.ref,
    last: undefined,
    sets: ex.sets.map((s) => (s.done ? s : { ...s, kg: '' })),
  };
  return { ...active, exercises: active.exercises.map((e, i) => (i === index ? swapped : e)) };
}

/** Varighed i hele minutter (mindst 1). */
export function elapsedMinutes(active: ActiveWorkout, now: number = Date.now()): number {
  return Math.max(1, Math.round((now - active.startedAt) / 60000));
}

/** "mm:ss" eller "t:mm:ss" til uret. */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

/** Laver passet om til en træning. Kun afkrydsede sæt tæller. Ingen sæt = null. */
export function finishActive(active: ActiveWorkout, now: number = Date.now()): Workout | null {
  const exercises = active.exercises
    .map((e) => ({
      name: e.name,
      sets: e.sets
        .filter((s) => s.done)
        .map((s) => ({ reps: Math.round(parseNumber(s.reps)), kg: s.kg.trim() === '' ? 0 : parseNumber(s.kg) }))
        .filter((s) => Number.isFinite(s.reps) && s.reps > 0 && Number.isFinite(s.kg) && s.kg >= 0)
        .map((s) => ({ reps: s.reps, kg: Math.round(s.kg * 10) / 10 })),
    }))
    .filter((e) => e.sets.length > 0);
  if (exercises.length === 0) return null;
  return {
    name: active.dayName,
    type: active.type ?? 'strength',
    minutes: elapsedMinutes(active, now),
    met: active.met ?? STRENGTH_MET,
    exercises,
  };
}

export function doneSets(active: ActiveWorkout): { done: number; total: number } {
  const all = active.exercises.flatMap((e) => e.sets);
  return { done: all.filter((s) => s.done).length, total: all.length };
}

/** Læser gemt igangværende træning. Ugyldige data giver null. */
export function parseActive(raw: string | null): ActiveWorkout | null {
  if (!raw) return null;
  try {
    const a = JSON.parse(raw) as ActiveWorkout;
    if (typeof a.planDayId !== 'string' || typeof a.startedAt !== 'number' || !Array.isArray(a.exercises)) return null;
    const ok = a.exercises.every(
      (e) =>
        typeof e.name === 'string' &&
        Array.isArray(e.sets) &&
        e.sets.every((s) => typeof s.reps === 'string' && typeof s.kg === 'string' && typeof s.done === 'boolean'),
    );
    if (!ok) return null;
    // Gamle eller ugyldige værdier ignoreres (så bruges styrke som standard).
    if (typeof a.met !== 'number' || a.met < 1 || a.met > 20) delete a.met;
    if (a.type !== undefined && !['cardio', 'strength', 'sport', 'other'].includes(a.type)) delete a.type;
    return a;
  } catch {
    return null;
  }
}
