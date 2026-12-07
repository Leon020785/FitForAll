/**
 * Træningslog: det, brugeren har trænet i dag.
 * Forbrænding = MET × kropsvægt (kg) × timer. 1 MET ≈ 1 kcal pr. kg pr. time (hvile).
 * MET-værdier: Compendium of Physical Activities.
 */
import { timeOfDay, todayKey } from '../food-log/food-log';

export const WORKOUT_TYPES = ['cardio', 'strength', 'sport', 'other'] as const;
export type WorkoutType = (typeof WORKOUT_TYPES)[number];

export interface StrengthSet {
  reps: number;
  kg: number;
}

export interface Exercise {
  name: string;
  sets: StrengthSet[];
}

/** En aktivitet, som AI'en eller brugeren har beskrevet. */
export interface Workout {
  name: string;
  type: WorkoutType;
  minutes: number;
  /** Hvor hårdt: 1 = hvile. Typisk 2–12. */
  met: number;
  exercises: Exercise[];
}

export interface WorkoutEntry extends Workout {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  time: string;
  /** Forbrænding beregnet ved gem med brugerens vægt. null = vægt mangler. */
  kcal: number | null;
  /** ai = via coachen, manual = "Tilføj selv", plan = gennemført pas fra træningsplanen, gps = optaget tur. */
  source: 'ai' | 'manual' | 'plan' | 'gps';
  /** Hvilket pas i træningsplanen det var, ellers null. */
  planDayId: string | null;
}

const SOURCES: WorkoutEntry['source'][] = ['ai', 'manual', 'plan', 'gps'];

export interface TrainingDay {
  date: string;
  entries: WorkoutEntry[];
}

const MAX_MINUTES = 600;
const MIN_MET = 1;
const MAX_MET = 20;
const MAX_EXERCISES = 20;
const MAX_SETS = 20;

/**
 * Kcal forbrændt UD OVER hvile. Hvilen er allerede med i dagsbehovet,
 * så vi trækker 1 MET fra for ikke at tælle den to gange.
 */
export function workoutKcal(met: number, weightKg: number, minutes: number): number {
  return Math.round(Math.max(met - 1, 0) * weightKg * (minutes / 60));
}

/** Manuel indtastning: let / moderat / hård. Grænserne 3 og 6 MET er de almindelige for moderat og hård aktivitet. */
export const INTENSITY_MET = { light: 3, moderate: 5, hard: 8 } as const;
export type Intensity = keyof typeof INTENSITY_MET;

export function totalVolume(exercises: Exercise[]): number {
  return exercises.reduce((sum, e) => sum + e.sets.reduce((s, set) => s + set.reps * set.kg, 0), 0);
}

export function sumBurned(entries: WorkoutEntry[]): { kcal: number; minutes: number } {
  return entries.reduce(
    (acc, e) => ({ kcal: acc.kcal + (e.kcal ?? 0), minutes: acc.minutes + e.minutes }),
    { kcal: 0, minutes: 0 },
  );
}

const num = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null;

function parseExercises(raw: unknown): Exercise[] {
  if (!Array.isArray(raw)) return [];
  const result: Exercise[] = [];
  for (const r of raw.slice(0, MAX_EXERCISES)) {
    if (typeof r !== 'object' || r === null) continue;
    const o = r as Record<string, unknown>;
    const name = typeof o.name === 'string' ? o.name.trim().slice(0, 60) : '';
    if (!name) continue;
    const sets: StrengthSet[] = [];
    if (Array.isArray(o.sets)) {
      for (const s of o.sets.slice(0, MAX_SETS)) {
        if (typeof s !== 'object' || s === null) continue;
        const set = s as Record<string, unknown>;
        const reps = num(set.reps, 1, 200);
        const kg = num(set.kg ?? 0, 0, 1000);
        if (reps !== null && kg !== null) sets.push({ reps: Math.round(reps), kg: Math.round(kg * 10) / 10 });
      }
    }
    result.push({ name, sets });
  }
  return result;
}

/** Læser og validerer AI'ens liste af aktiviteter. Tom eller ugyldig liste giver null. */
export function parseWorkouts(raw: unknown): Workout[] | null {
  if (!Array.isArray(raw)) return null;
  const result: Workout[] = [];
  for (const r of raw.slice(0, 10)) {
    if (typeof r !== 'object' || r === null) continue;
    const o = r as Record<string, unknown>;
    const name = typeof o.name === 'string' ? o.name.trim().slice(0, 60) : '';
    const minutes = num(o.minutes, 1, MAX_MINUTES);
    const met = num(o.met, MIN_MET, MAX_MET);
    if (!name || minutes === null || met === null) continue;
    const type = WORKOUT_TYPES.includes(o.type as WorkoutType) ? (o.type as WorkoutType) : 'other';
    result.push({ name, type, minutes: Math.round(minutes), met: Math.round(met * 10) / 10, exercises: parseExercises(o.exercises) });
  }
  return result.length > 0 ? result : null;
}

export function toWorkoutEntries(
  workouts: Workout[],
  weightKg: number | null,
  source: WorkoutEntry['source'],
  now: Date = new Date(),
  planDayId: string | null = null,
): WorkoutEntry[] {
  const time = timeOfDay(now);
  const date = todayKey(now);
  // Tilfældig endelse: to gem i samme millisekund må ikke overskrive hinanden.
  const tag = Math.random().toString(36).slice(2, 7);
  return workouts.map((w, i) => ({
    ...w,
    id: `${now.getTime()}-${i}-${tag}`,
    date,
    time,
    source,
    planDayId,
    kcal: weightKg === null ? null : workoutKcal(w.met, weightKg, w.minutes),
  }));
}

/** Sådan ligger en træning i databasen. */
export interface WorkoutRow {
  id: string;
  date: string;
  time: string;
  name: string;
  type: string;
  minutes: number;
  met: number;
  kcal: number | null;
  source: string;
  exercises: string;
  plan_day: string | null;
}

/** Database-række → træning. Ødelagte rækker giver null i stedet for at vælte appen. */
export function rowToEntry(row: WorkoutRow): WorkoutEntry | null {
  let exercises: unknown = [];
  try {
    exercises = JSON.parse(row.exercises);
  } catch {
    exercises = [];
  }
  const [w] = parseWorkouts([{ ...row, exercises }]) ?? [];
  if (!w || !SOURCES.includes(row.source as WorkoutEntry['source'])) return null;
  return {
    ...w,
    id: row.id,
    date: row.date,
    time: row.time,
    kcal: row.kcal,
    source: row.source as WorkoutEntry['source'],
    planDayId: row.plan_day,
  };
}

export interface ManualWorkoutInput {
  name: string;
  minutes: string;
  intensity: Intensity;
}

export type ManualWorkoutResult = { ok: true; workout: Workout } | { ok: false; error: 'name' | 'minutes' };

export function validateManualWorkout(input: ManualWorkoutInput): ManualWorkoutResult {
  const name = input.name.trim();
  if (!name) return { ok: false, error: 'name' };
  const minutes = Number(input.minutes.trim().replace(',', '.'));
  if (input.minutes.trim() === '' || !Number.isFinite(minutes) || minutes < 1 || minutes > MAX_MINUTES) {
    return { ok: false, error: 'minutes' };
  }
  return {
    ok: true,
    workout: { name: name.slice(0, 60), type: 'other', minutes: Math.round(minutes), met: INTENSITY_MET[input.intensity], exercises: [] },
  };
}

/* ---------- Gem på telefonen ---------- */

export function serializeTraining(day: TrainingDay): string {
  return JSON.stringify({ v: 1, ...day });
}

/** Kun til at flytte gamle data (før databasen) over. Ugyldige data giver null; en anden dag giver en tom dag. */
export function parseStoredTraining(raw: string | null, today: string): TrainingDay | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const d = data as { v?: unknown; date?: unknown; entries?: unknown };
  if (d.v !== 1 || typeof d.date !== 'string' || !Array.isArray(d.entries)) return null;
  if (d.date !== today) return { date: today, entries: [] };

  const entries: WorkoutEntry[] = [];
  for (const r of d.entries) {
    if (typeof r !== 'object' || r === null) continue;
    const o = r as Record<string, unknown>;
    const [w] = parseWorkouts([o]) ?? [];
    if (!w || typeof o.id !== 'string' || typeof o.time !== 'string') continue;
    if (o.source !== 'ai' && o.source !== 'manual') continue;
    const kcal = o.kcal === null ? null : num(o.kcal, 0, 10000);
    if (kcal === null && o.kcal !== null) continue;
    entries.push({
      ...w,
      id: o.id,
      date: today,
      time: o.time,
      source: o.source,
      planDayId: null,
      kcal: kcal === null ? null : Math.round(kcal),
    });
  }
  return { date: today, entries };
}
