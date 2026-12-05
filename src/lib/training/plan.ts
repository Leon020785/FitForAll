/**
 * Træningsplan: et program med pas (fx Push, Pull, Ben), som brugeren gennemfører på skift.
 * Laves af coachen eller vælges blandt færdige skabeloner (virker uden AI).
 */
import { TEMPLATE_REFS } from '../exercises/library';
import type { WorkoutEntry } from './training';

export const LEVELS = ['beginner', 'intermediate', 'advanced'] as const;
export const GOALS = ['muscle', 'strength', 'weightloss', 'fitness', 'health'] as const;
export const EQUIPMENT = ['gym', 'home', 'none'] as const;
export type Level = (typeof LEVELS)[number];
export type Goal = (typeof GOALS)[number];
export type Equipment = (typeof EQUIPMENT)[number];

export interface PlanExercise {
  name: string;
  sets: number;
  /** Fx "8–10" eller "30 sek". */
  reps: string;
  /** Pause mellem sæt i sekunder. */
  restSec: number;
  note?: string;
  /** Id i øvelsesbiblioteket (billeder og guide), når det er kendt. */
  ref?: string;
  /** Øvelsens engelske navn – bruges til at finde den i biblioteket. */
  en?: string;
}

export interface PlanDay {
  id: string;
  name: string;
  focus: string;
  exercises: PlanExercise[];
}

export interface TrainingPlan {
  name: string;
  level: Level;
  goal: Goal;
  daysPerWeek: number;
  equipment: Equipment;
  days: PlanDay[];
  notes: string;
  createdAt: string;
}

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const int = (v: unknown, min: number, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? Math.round(v) : null;

function parseExercise(raw: unknown): PlanExercise | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const name = str(o.name, 60);
  const sets = int(o.sets, 1, 10);
  const reps = typeof o.reps === 'number' ? String(Math.round(o.reps)) : str(o.reps, 20);
  if (!name || sets === null || !reps) return null;
  const note = str(o.note, 120);
  const ref = str(o.ref, 80);
  const en = str(o.en, 80);
  return {
    name,
    sets,
    reps,
    restSec: int(o.restSec, 0, 600) ?? 90,
    ...(note ? { note } : {}),
    ...(ref ? { ref } : {}),
    ...(en ? { en } : {}),
  };
}

/** Læser og validerer en plan fra AI'en eller fra lageret. Ugyldig plan giver null. */
export function parsePlan(raw: unknown, now: Date = new Date(), defaultName = 'Min træningsplan'): TrainingPlan | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const o = raw as Record<string, unknown>;
  if (!Array.isArray(o.days)) return null;
  const days: PlanDay[] = [];
  const usedIds = new Set<string>();
  o.days.slice(0, 7).forEach((d, i) => {
    if (typeof d !== 'object' || d === null) return;
    const day = d as Record<string, unknown>;
    const name = str(day.name, 40);
    const exercises = Array.isArray(day.exercises)
      ? day.exercises.slice(0, 15).map(parseExercise).filter((e): e is PlanExercise => e !== null)
      : [];
    if (!name || exercises.length === 0) return;
    let id = str(day.id, 30) || `day${i + 1}`;
    if (usedIds.has(id)) id = `${id}-${i + 1}`;
    usedIds.add(id);
    days.push({ id, name, focus: str(day.focus, 80), exercises });
  });
  if (days.length === 0) return null;
  return {
    name: str(o.name, 60) || defaultName,
    level: LEVELS.includes(o.level as Level) ? (o.level as Level) : 'beginner',
    goal: GOALS.includes(o.goal as Goal) ? (o.goal as Goal) : 'health',
    daysPerWeek: int(o.daysPerWeek, 1, 7) ?? days.length,
    equipment: EQUIPMENT.includes(o.equipment as Equipment) ? (o.equipment as Equipment) : 'gym',
    days,
    notes: str(o.notes, 400),
    createdAt: typeof o.createdAt === 'string' ? o.createdAt : now.toISOString(),
  };
}

/** Næste pas i rækkefølgen efter det senest gennemførte. */
export function nextPlanDay(plan: TrainingPlan, history: WorkoutEntry[]): PlanDay {
  const done = [...history].reverse().find((e) => e.planDayId && plan.days.some((d) => d.id === e.planDayId));
  if (!done) return plan.days[0];
  const index = plan.days.findIndex((d) => d.id === done.planDayId);
  return plan.days[(index + 1) % plan.days.length];
}

/** Anslået varighed: sæt × (ca. 45 sek arbejde + pause) + 10 min opvarmning. */
export function estimateMinutes(day: PlanDay): number {
  const seconds = day.exercises.reduce((sum, e) => sum + e.sets * (45 + e.restSec), 0);
  return Math.round(seconds / 60 + 10);
}

/* ---------- Færdige skabeloner (virker uden AI) ---------- */

/** Tekster til skabelonerne på brugerens sprog (fra i18n). */
export interface TemplateText {
  defaultPlanName: string;
  exercises: Record<ExerciseId, string>;
  /** Enheder i gentagelser, fx "sek", "pr. ben", "skridt". */
  units: { sec: string; perLeg: string; steps: string };
  pushupNote: string;
  templates: Record<TemplateId, { name: string; notes: string; days: Record<string, { name: string; focus: string }> }>;
}

export const EXERCISE_IDS = [
  'squat', 'bench', 'cableRow', 'rdl', 'plank', 'legPress', 'dbShoulderPress', 'latPulldown', 'hipThrust',
  'deadBug', 'barbellRow', 'bicepsCurl', 'tricepsPushdown', 'legCurl', 'calfRaise', 'hangingLegRaise',
  'inclineDbPress', 'shoulderPress', 'lateralRaise', 'overheadTriceps', 'deadlift', 'pullups', 'facePulls',
  'hammerCurl', 'bulgarianSplitSquat', 'bodyweightSquat', 'pushups', 'lunges', 'gluteBridge', 'superman',
  'chairStand', 'wallPushup', 'supportedCalfRaise', 'singleLegStand', 'heelToeWalk', 'bandRow',
] as const;
export type ExerciseId = (typeof EXERCISE_IDS)[number];

export const TEMPLATE_IDS = ['beginner-fullbody', 'upper-lower', 'ppl', 'home', 'balance'] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

/** Gentagelser kan indeholde {sec}, {perLeg} og {steps}, som oversættes. */
interface TemplateExercise {
  id: ExerciseId;
  sets: number;
  reps: string;
  restSec: number;
  pushupNote?: boolean;
}

interface TemplateShape {
  id: TemplateId;
  level: Level;
  goal: Goal;
  daysPerWeek: number;
  equipment: Equipment;
  days: { id: string; exercises: TemplateExercise[] }[];
}

const ex = (id: ExerciseId, sets: number, reps: string, restSec: number, pushupNote = false): TemplateExercise => ({
  id,
  sets,
  reps,
  restSec,
  ...(pushupNote ? { pushupNote } : {}),
});

export const TEMPLATES: TemplateShape[] = [
  {
    id: 'beginner-fullbody',
    level: 'beginner',
    goal: 'muscle',
    daysPerWeek: 3,
    equipment: 'gym',
    days: [
      {
        id: 'a',
        exercises: [ex('squat', 3, '8–10', 120), ex('bench', 3, '8–10', 120), ex('cableRow', 3, '10–12', 90), ex('rdl', 2, '10', 120), ex('plank', 3, '30 {sec}', 60)],
      },
      {
        id: 'b',
        exercises: [ex('legPress', 3, '10–12', 90), ex('dbShoulderPress', 3, '8–10', 90), ex('latPulldown', 3, '10–12', 90), ex('hipThrust', 3, '10', 90), ex('deadBug', 3, '10', 60)],
      },
    ],
  },
  {
    id: 'upper-lower',
    level: 'intermediate',
    goal: 'muscle',
    daysPerWeek: 4,
    equipment: 'gym',
    days: [
      {
        id: 'upper',
        exercises: [ex('bench', 4, '6–8', 150), ex('barbellRow', 4, '6–8', 150), ex('dbShoulderPress', 3, '8–10', 120), ex('latPulldown', 3, '10–12', 90), ex('bicepsCurl', 2, '10–12', 60), ex('tricepsPushdown', 2, '10–12', 60)],
      },
      {
        id: 'lower',
        exercises: [ex('squat', 4, '6–8', 180), ex('rdl', 3, '8–10', 150), ex('legPress', 3, '10–12', 120), ex('legCurl', 3, '10–12', 90), ex('calfRaise', 3, '12–15', 60), ex('hangingLegRaise', 3, '10–12', 60)],
      },
    ],
  },
  {
    id: 'ppl',
    level: 'advanced',
    goal: 'muscle',
    daysPerWeek: 6,
    equipment: 'gym',
    days: [
      {
        id: 'push',
        exercises: [ex('bench', 4, '6–8', 150), ex('inclineDbPress', 3, '8–10', 120), ex('shoulderPress', 3, '8–10', 120), ex('lateralRaise', 3, '12–15', 60), ex('tricepsPushdown', 3, '10–12', 60), ex('overheadTriceps', 2, '12', 60)],
      },
      {
        id: 'pull',
        exercises: [ex('deadlift', 3, '5', 180), ex('pullups', 3, '6–10', 120), ex('barbellRow', 3, '8–10', 120), ex('facePulls', 3, '12–15', 60), ex('bicepsCurl', 3, '10–12', 60), ex('hammerCurl', 2, '12', 60)],
      },
      {
        id: 'legs',
        exercises: [ex('squat', 4, '6–8', 180), ex('rdl', 3, '8–10', 150), ex('bulgarianSplitSquat', 3, '10 {perLeg}', 90), ex('legCurl', 3, '10–12', 90), ex('calfRaise', 4, '12–15', 60)],
      },
    ],
  },
  {
    id: 'home',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'none',
    days: [
      {
        id: 'home',
        exercises: [ex('bodyweightSquat', 3, '15', 60), ex('pushups', 3, '8–15', 60, true), ex('lunges', 3, '10 {perLeg}', 60), ex('gluteBridge', 3, '15', 60), ex('plank', 3, '30–45 {sec}', 45), ex('superman', 3, '12', 45)],
      },
    ],
  },
  {
    id: 'balance',
    level: 'beginner',
    goal: 'health',
    daysPerWeek: 2,
    equipment: 'home',
    days: [
      {
        id: 'balance',
        exercises: [ex('chairStand', 3, '10', 90), ex('wallPushup', 3, '10', 60), ex('supportedCalfRaise', 3, '12', 60), ex('singleLegStand', 3, '20–30 {sec} {perLeg}', 45), ex('heelToeWalk', 3, '10 {steps}', 45), ex('bandRow', 3, '12', 60)],
      },
    ],
  },
];

function fillUnits(reps: string, units: TemplateText['units']): string {
  return reps.replace('{sec}', units.sec).replace('{perLeg}', units.perLeg).replace('{steps}', units.steps);
}

/** Navn og noter for en skabelon på brugerens sprog – til listen "Vælg en færdig plan". */
export function templateInfo(id: TemplateId, text: TemplateText): { name: string; notes: string } {
  return { name: text.templates[id].name, notes: text.templates[id].notes };
}

/** Laver en plan ud fra en skabelon med tekster på brugerens sprog. */
export function planFromTemplate(id: string, text: TemplateText, now: Date = new Date()): TrainingPlan | null {
  const shape = TEMPLATES.find((t) => t.id === id);
  if (!shape) return null;
  const info = text.templates[shape.id];
  return {
    name: info.name,
    level: shape.level,
    goal: shape.goal,
    daysPerWeek: shape.daysPerWeek,
    equipment: shape.equipment,
    notes: info.notes,
    createdAt: now.toISOString(),
    days: shape.days.map((d) => ({
      id: d.id,
      name: info.days[d.id]?.name ?? d.id,
      focus: info.days[d.id]?.focus ?? '',
      exercises: d.exercises.map((e) => ({
        name: text.exercises[e.id],
        sets: e.sets,
        reps: fillUnits(e.reps, text.units),
        restSec: e.restSec,
        ...(e.pushupNote ? { note: text.pushupNote } : {}),
        ...(TEMPLATE_REFS[e.id] ? { ref: TEMPLATE_REFS[e.id] as string } : {}),
      })),
    })),
  };
}
