/**
 * Træningsplan: et program med pas (fx Push, Pull, Ben), som brugeren gennemfører på skift.
 * Laves af coachen eller vælges blandt færdige skabeloner (virker uden AI).
 */
import { TEMPLATE_REFS } from '../exercises/library';
import { SPORTS, type Sport } from '../sports';
import { WORKOUT_TYPES, type WorkoutEntry, type WorkoutType } from './training';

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
  /** Minutter pr. sæt for tidsbaserede punkter (fx løbetur), så tiden for passet passer. */
  minutes?: number;
}

export interface PlanDay {
  id: string;
  name: string;
  focus: string;
  exercises: PlanExercise[];
  /** Forbrænding for passet (MET). Mangler = styrketræning. */
  met?: number;
  /** Hvilken slags træning passet logges som. Mangler = styrke. */
  type?: WorkoutType;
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
  /** Sporten planen er lavet til (mangler = styrketræning). */
  sport?: Sport;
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
  const minutes = int(o.minutes, 1, 300);
  return {
    name,
    sets,
    reps,
    restSec: int(o.restSec, 0, 600) ?? 90,
    ...(note ? { note } : {}),
    ...(ref ? { ref } : {}),
    ...(en ? { en } : {}),
    ...(minutes !== null ? { minutes } : {}),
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
    const met = typeof day.met === 'number' && day.met >= 1 && day.met <= 20 ? day.met : null;
    const type = WORKOUT_TYPES.includes(day.type as WorkoutType) ? (day.type as WorkoutType) : null;
    days.push({ id, name, focus: str(day.focus, 80), exercises, ...(met !== null ? { met } : {}), ...(type ? { type } : {}) });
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
    ...(SPORTS.includes(o.sport as Sport) ? { sport: o.sport as Sport } : {}),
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
  // Tidsbaserede punkter (løbetur, runder) bruger deres egne minutter; ellers ca. 45 sek pr. sæt.
  const seconds = day.exercises.reduce((sum, e) => sum + e.sets * ((e.minutes ? e.minutes * 60 : 45) + e.restSec), 0);
  return Math.round(seconds / 60 + 10);
}

/* ---------- Færdige skabeloner (virker uden AI) ---------- */

/** Tekster til skabelonerne på brugerens sprog (fra i18n). */
export interface TemplateText {
  defaultPlanName: string;
  exercises: Record<ExerciseId, string>;
  /** Enheder i gentagelser, fx "sek", "pr. ben", "skridt". */
  units: { sec: string; perLeg: string; steps: string; min: string; m: string };
  pushupNote: string;
  templates: Record<TemplateId, { name: string; notes: string; days: Record<string, { name: string; focus: string }> }>;
}

export const EXERCISE_IDS = [
  'squat', 'bench', 'cableRow', 'rdl', 'plank', 'legPress', 'dbShoulderPress', 'latPulldown', 'hipThrust',
  'deadBug', 'barbellRow', 'bicepsCurl', 'tricepsPushdown', 'legCurl', 'calfRaise', 'hangingLegRaise',
  'inclineDbPress', 'shoulderPress', 'lateralRaise', 'overheadTriceps', 'deadlift', 'pullups', 'facePulls',
  'hammerCurl', 'bulgarianSplitSquat', 'bodyweightSquat', 'pushups', 'lunges', 'gluteBridge', 'superman',
  'chairStand', 'wallPushup', 'supportedCalfRaise', 'singleLegStand', 'heelToeWalk', 'bandRow',
  // Sportsgrene
  'easyRun', 'warmupJog', 'intervalRun', 'cooldownJog', 'strides', 'sideBridge',
  'singleLegBridge', 'stepUps', 'easyRide', 'warmupRide', 'intervalRide', 'warmupSwim',
  'swimDrills', 'steadySwim', 'intervalSwim', 'externalRotation', 'ropeJumping', 'shadowBoxing',
  'bagWork', 'mountainClimbers', 'russianTwist', 'jumpSquat', 'medBallSlam', 'sprints',
  'lateralBound', 'fastSkipping', 'nordicCurl', 'gobletSquat', 'catStretch', 'childsPose',
  'downwardDog', 'worldsGreatest', 'hipFlexorStretch', 'hamstringStretch', 'briskWalk', 'kbSwing',
  'boxJump', 'burpees', 'kbThruster', 'rowing', 'pushPress', 'frontSquat',
  'sitUps', 'courtPlay', 'shadowSwings', 'teamPractice', 'golfRound', 'danceSession', 'hike',
] as const;
export type ExerciseId = (typeof EXERCISE_IDS)[number];

export const TEMPLATE_IDS = [
  'beginner-fullbody', 'upper-lower', 'ppl', 'home', 'balance',
  'running', 'cycling', 'swimming', 'boxing', 'football', 'yoga', 'walking', 'crossfit',
  'padel', 'tennis', 'basketball', 'handball', 'badminton', 'volleyball', 'golf', 'dance', 'hiking',
] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

/** Gentagelser kan indeholde {sec}, {perLeg}, {steps}, {min} og {m}, som oversættes. */
interface TemplateExercise {
  id: ExerciseId;
  sets: number;
  reps: string;
  restSec: number;
  pushupNote?: boolean;
  /** Minutter pr. sæt for tidsbaserede punkter. */
  minutes?: number;
}

interface TemplateShape {
  id: TemplateId;
  level: Level;
  goal: Goal;
  daysPerWeek: number;
  equipment: Equipment;
  /** Sat for sportsplaner; mangler for styrkeplaner. */
  sport?: Sport;
  days: { id: string; met?: number; type?: WorkoutType; exercises: TemplateExercise[] }[];
}

const ex = (id: ExerciseId, sets: number, reps: string, restSec: number, pushupNote = false): TemplateExercise => ({
  id,
  sets,
  reps,
  restSec,
  ...(pushupNote ? { pushupNote } : {}),
});

/** Tidsbaseret punkt, fx "30 {min}" løb: minutes = minutter pr. sæt. */
const timed = (id: ExerciseId, sets: number, reps: string, restSec: number, minutes: number): TemplateExercise => ({
  ...ex(id, sets, reps, restSec),
  minutes,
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
  /* ---------- Sportsgrene (MET-skøn fra Compendium of Physical Activities) ---------- */
  {
    id: 'running',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'none',
    sport: 'running',
    days: [
      { id: 'easy', met: 8, type: 'cardio', exercises: [timed('easyRun', 1, '30–40 {min}', 0, 35), ex('strides', 4, '20 {sec}', 60)] },
      { id: 'intervals', met: 9, type: 'cardio', exercises: [timed('warmupJog', 1, '10 {min}', 0, 10), timed('intervalRun', 6, '2 {min}', 90, 2), timed('cooldownJog', 1, '10 {min}', 0, 10)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('bulgarianSplitSquat', 3, '10 {perLeg}', 90), ex('singleLegBridge', 3, '12 {perLeg}', 60), ex('calfRaise', 3, '15', 60), ex('stepUps', 3, '10 {perLeg}', 60), ex('sideBridge', 3, '30 {sec}', 45), ex('deadBug', 3, '10', 45)] },
    ],
  },
  {
    id: 'cycling',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'gym',
    sport: 'cycling',
    days: [
      { id: 'endurance', met: 7, type: 'cardio', exercises: [timed('easyRide', 1, '60–90 {min}', 0, 60)] },
      { id: 'intervals', met: 9, type: 'cardio', exercises: [timed('warmupRide', 1, '10 {min}', 0, 10), timed('intervalRide', 5, '4 {min}', 120, 4), timed('easyRide', 1, '10 {min}', 0, 10)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('squat', 3, '8', 120), ex('rdl', 3, '10', 90), ex('lunges', 3, '10 {perLeg}', 60), ex('hipThrust', 3, '10', 90), ex('superman', 3, '12', 45), ex('plank', 3, '45 {sec}', 45)] },
    ],
  },
  {
    id: 'swimming',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'gym',
    sport: 'swimming',
    days: [
      { id: 'technique', met: 6, type: 'cardio', exercises: [timed('warmupSwim', 1, '200 {m}', 0, 6), timed('swimDrills', 4, '50 {m}', 30, 2), timed('steadySwim', 1, '600–800 {m}', 0, 20)] },
      { id: 'intervals', met: 8, type: 'cardio', exercises: [timed('warmupSwim', 1, '200 {m}', 0, 6), timed('intervalSwim', 8, '100 {m}', 20, 2), timed('steadySwim', 1, '200 {m}', 0, 6)] },
      { id: 'dryland', met: 5, type: 'strength', exercises: [ex('latPulldown', 3, '10', 90), ex('externalRotation', 3, '15', 45), ex('facePulls', 3, '15', 60), ex('pushups', 3, '8–12', 60, true), ex('superman', 3, '12', 45), ex('plank', 3, '45 {sec}', 45)] },
    ],
  },
  {
    id: 'boxing',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'home',
    sport: 'boxing',
    days: [
      { id: 'rounds', met: 7, type: 'sport', exercises: [timed('ropeJumping', 3, '3 {min}', 60, 3), timed('shadowBoxing', 3, '3 {min}', 60, 3), timed('bagWork', 4, '3 {min}', 60, 3)] },
      { id: 'conditioning', met: 8, type: 'cardio', exercises: [ex('jumpSquat', 4, '10', 60), ex('mountainClimbers', 4, '30 {sec}', 30), ex('burpees', 4, '10', 60), ex('russianTwist', 3, '20', 45)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('pushups', 3, '10–15', 60, true), ex('pullups', 3, '6–10', 90), ex('medBallSlam', 3, '10', 60), ex('lunges', 3, '10 {perLeg}', 60), ex('sideBridge', 3, '30 {sec}', 45)] },
    ],
  },
  {
    id: 'football',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'none',
    sport: 'football',
    days: [
      { id: 'speed', met: 7, type: 'sport', exercises: [ex('fastSkipping', 3, '20 {m}', 45), ex('sprints', 8, '20 {m}', 60), ex('lateralBound', 3, '8 {perLeg}', 60)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('gobletSquat', 3, '10', 90), ex('nordicCurl', 3, '5', 120), ex('bulgarianSplitSquat', 3, '8 {perLeg}', 90), ex('calfRaise', 3, '15', 60), ex('sideBridge', 3, '30 {sec}', 45)] },
      { id: 'conditioning', met: 8, type: 'cardio', exercises: [timed('warmupJog', 1, '10 {min}', 0, 10), timed('intervalRun', 8, '1 {min}', 60, 1), timed('cooldownJog', 1, '5 {min}', 0, 5)] },
    ],
  },
  {
    id: 'yoga',
    level: 'beginner',
    goal: 'health',
    daysPerWeek: 3,
    equipment: 'none',
    sport: 'yoga',
    days: [
      { id: 'flow', met: 3, type: 'other', exercises: [ex('catStretch', 2, '10', 15), ex('downwardDog', 3, '30 {sec}', 15), ex('worldsGreatest', 2, '5 {perLeg}', 15), ex('childsPose', 2, '60 {sec}', 0)] },
      { id: 'strength', met: 3.5, type: 'strength', exercises: [ex('gluteBridge', 3, '12', 30), ex('plank', 3, '30 {sec}', 30), ex('sideBridge', 2, '20 {sec}', 30), ex('superman', 3, '10', 30), ex('bodyweightSquat', 3, '12', 45)] },
      { id: 'stretch', met: 2.5, type: 'other', exercises: [ex('hipFlexorStretch', 2, '45 {sec} {perLeg}', 15), ex('hamstringStretch', 2, '45 {sec} {perLeg}', 15), ex('childsPose', 2, '60 {sec}', 0), ex('catStretch', 2, '10', 15)] },
    ],
  },
  {
    id: 'walking',
    level: 'beginner',
    goal: 'health',
    daysPerWeek: 3,
    equipment: 'none',
    sport: 'walking',
    days: [
      { id: 'walk', met: 4, type: 'cardio', exercises: [timed('briskWalk', 1, '30 {min}', 0, 30)] },
      { id: 'strength', met: 3.5, type: 'strength', exercises: [ex('chairStand', 3, '10', 60), ex('supportedCalfRaise', 3, '12', 45), ex('wallPushup', 3, '10', 60), ex('singleLegStand', 3, '20 {sec} {perLeg}', 30)] },
      { id: 'long', met: 4, type: 'cardio', exercises: [timed('briskWalk', 1, '45–60 {min}', 0, 45)] },
    ],
  },
  {
    id: 'crossfit',
    level: 'intermediate',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'gym',
    sport: 'crossfit',
    days: [
      { id: 'wodA', met: 8, type: 'sport', exercises: [timed('rowing', 1, '5 {min}', 0, 5), ex('kbSwing', 5, '15', 60), ex('boxJump', 5, '10', 60), ex('pushups', 5, '10', 60, true), ex('burpees', 5, '8', 60)] },
      { id: 'wodB', met: 8, type: 'sport', exercises: [timed('ropeJumping', 1, '3 {min}', 0, 3), ex('kbThruster', 4, '12', 90), ex('pullups', 4, '8', 90), ex('sitUps', 4, '15', 45), timed('rowing', 4, '250 {m}', 90, 1)] },
      { id: 'strength', met: 6, type: 'strength', exercises: [ex('frontSquat', 5, '5', 150), ex('deadlift', 3, '5', 180), ex('pushPress', 4, '6', 120), ex('hangingLegRaise', 3, '10', 60)] },
    ],
  },
  /* MET-skøn fra Compendium of Physical Activities (2011): tennis 7,3; ketsjersport ca. 6–7;
     badminton 5,5; basketball (kamp) 8; håndbold 8; volleyball 4; golf (gå med køller) 4,3; dans ca. 5; vandring 6. */
  {
    id: 'padel',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'home',
    sport: 'padel',
    days: [
      { id: 'play', met: 6, type: 'sport', exercises: [timed('warmupJog', 1, '5 {min}', 0, 5), timed('courtPlay', 1, '60–90 {min}', 0, 75)] },
      { id: 'agility', met: 7, type: 'sport', exercises: [ex('fastSkipping', 3, '20 {m}', 45), ex('lateralBound', 3, '8 {perLeg}', 60), ex('sprints', 6, '10 {m}', 60), ex('shadowSwings', 3, '20', 45)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('externalRotation', 3, '12', 45), ex('bulgarianSplitSquat', 3, '8 {perLeg}', 90), ex('russianTwist', 3, '12', 45), ex('sideBridge', 3, '30 {sec}', 45), ex('calfRaise', 3, '15', 45)] },
    ],
  },
  {
    id: 'tennis',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'home',
    sport: 'tennis',
    days: [
      { id: 'play', met: 7.3, type: 'sport', exercises: [timed('warmupJog', 1, '5 {min}', 0, 5), timed('courtPlay', 1, '60 {min}', 0, 60)] },
      { id: 'agility', met: 7, type: 'sport', exercises: [ex('fastSkipping', 3, '20 {m}', 45), ex('lateralBound', 3, '8 {perLeg}', 60), ex('sprints', 6, '10 {m}', 60), ex('shadowSwings', 3, '20', 45)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('externalRotation', 3, '12', 45), ex('lunges', 3, '10 {perLeg}', 60), ex('russianTwist', 3, '12', 45), ex('sideBridge', 3, '30 {sec}', 45), ex('medBallSlam', 3, '10', 60)] },
    ],
  },
  {
    id: 'basketball',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'none',
    sport: 'basketball',
    days: [
      { id: 'play', met: 8, type: 'sport', exercises: [timed('warmupJog', 1, '5 {min}', 0, 5), timed('teamPractice', 1, '60–90 {min}', 0, 75)] },
      { id: 'jump', met: 7, type: 'sport', exercises: [ex('jumpSquat', 3, '8', 90), ex('lateralBound', 3, '8 {perLeg}', 60), ex('sprints', 6, '20 {m}', 60), ex('singleLegStand', 3, '30 {sec} {perLeg}', 30)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('gobletSquat', 3, '10', 90), ex('singleLegBridge', 3, '10 {perLeg}', 60), ex('calfRaise', 3, '15', 45), ex('stepUps', 3, '10 {perLeg}', 60), ex('plank', 3, '40 {sec}', 45)] },
    ],
  },
  {
    id: 'handball',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'home',
    sport: 'handball',
    days: [
      { id: 'play', met: 8, type: 'sport', exercises: [timed('warmupJog', 1, '10 {min}', 0, 10), timed('teamPractice', 1, '60–90 {min}', 0, 75)] },
      { id: 'speed', met: 7, type: 'sport', exercises: [ex('fastSkipping', 3, '20 {m}', 45), ex('sprints', 8, '20 {m}', 60), ex('lateralBound', 3, '8 {perLeg}', 60), ex('medBallSlam', 3, '10', 60)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('externalRotation', 3, '12', 45), ex('nordicCurl', 3, '5', 120), ex('gobletSquat', 3, '10', 90), ex('pushups', 3, '10', 60, true), ex('sideBridge', 3, '30 {sec}', 45)] },
    ],
  },
  {
    id: 'badminton',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'home',
    sport: 'badminton',
    days: [
      { id: 'play', met: 5.5, type: 'sport', exercises: [timed('warmupJog', 1, '5 {min}', 0, 5), timed('courtPlay', 1, '60 {min}', 0, 60)] },
      { id: 'agility', met: 7, type: 'sport', exercises: [ex('lunges', 3, '10 {perLeg}', 60), ex('lateralBound', 3, '8 {perLeg}', 60), ex('jumpSquat', 3, '8', 90), ex('shadowSwings', 3, '20', 45)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('externalRotation', 3, '12', 45), ex('bulgarianSplitSquat', 3, '8 {perLeg}', 90), ex('calfRaise', 3, '15', 45), ex('sideBridge', 3, '30 {sec}', 45)] },
    ],
  },
  {
    id: 'volleyball',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'home',
    sport: 'volleyball',
    days: [
      { id: 'play', met: 4, type: 'sport', exercises: [timed('warmupJog', 1, '5 {min}', 0, 5), timed('teamPractice', 1, '60–90 {min}', 0, 75)] },
      { id: 'jump', met: 6, type: 'sport', exercises: [ex('jumpSquat', 4, '6', 90), ex('boxJump', 3, '6', 90), ex('lateralBound', 3, '8 {perLeg}', 60), ex('singleLegStand', 3, '30 {sec} {perLeg}', 30)] },
      { id: 'strength', met: 5, type: 'strength', exercises: [ex('externalRotation', 3, '12', 45), ex('gobletSquat', 3, '10', 90), ex('calfRaise', 3, '15', 45), ex('pushups', 3, '10', 60, true), ex('plank', 3, '40 {sec}', 45)] },
    ],
  },
  {
    id: 'golf',
    level: 'beginner',
    goal: 'health',
    daysPerWeek: 2,
    equipment: 'home',
    sport: 'golf',
    days: [
      { id: 'round', met: 4.3, type: 'sport', exercises: [timed('golfRound', 1, '120–240 {min}', 0, 180)] },
      { id: 'strength', met: 3.5, type: 'strength', exercises: [ex('worldsGreatest', 2, '5 {perLeg}', 30), ex('russianTwist', 3, '12', 45), ex('gluteBridge', 3, '12', 45), ex('externalRotation', 3, '12', 45), ex('sideBridge', 3, '30 {sec}', 45), ex('hipFlexorStretch', 2, '45 {sec} {perLeg}', 15)] },
    ],
  },
  {
    id: 'dance',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'none',
    sport: 'dance',
    days: [
      { id: 'dance', met: 5, type: 'sport', exercises: [timed('danceSession', 1, '45–60 {min}', 0, 50)] },
      { id: 'strength', met: 3.5, type: 'strength', exercises: [ex('bodyweightSquat', 3, '15', 45), ex('lunges', 3, '10 {perLeg}', 60), ex('calfRaise', 3, '15', 45), ex('singleLegStand', 3, '30 {sec} {perLeg}', 30), ex('plank', 3, '30 {sec}', 45)] },
      { id: 'stretch', met: 2.5, type: 'other', exercises: [ex('hipFlexorStretch', 2, '45 {sec} {perLeg}', 15), ex('hamstringStretch', 2, '45 {sec} {perLeg}', 15), ex('catStretch', 2, '10', 15), ex('childsPose', 2, '60 {sec}', 0)] },
    ],
  },
  {
    id: 'hiking',
    level: 'beginner',
    goal: 'health',
    daysPerWeek: 2,
    equipment: 'none',
    sport: 'hiking',
    days: [
      { id: 'hike', met: 6, type: 'cardio', exercises: [timed('hike', 1, '60–180 {min}', 0, 120)] },
      { id: 'strength', met: 4, type: 'strength', exercises: [ex('stepUps', 3, '10 {perLeg}', 60), ex('lunges', 3, '10 {perLeg}', 60), ex('calfRaise', 3, '15', 45), ex('singleLegStand', 3, '30 {sec} {perLeg}', 30), ex('sideBridge', 3, '30 {sec}', 45)] },
    ],
  },
];

function fillUnits(reps: string, units: TemplateText['units']): string {
  return reps.replace(/\{(sec|perLeg|steps|min|m)\}/g, (_, k: keyof TemplateText['units']) => units[k]);
}

/** Skabeloner til en bestemt sport (tom liste for styrke). */
export function templatesForSport(sport: Sport): TemplateShape[] {
  return TEMPLATES.filter((t) => t.sport === sport);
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
    ...(shape.sport ? { sport: shape.sport } : {}),
    days: shape.days.map((d) => ({
      id: d.id,
      name: info.days[d.id]?.name ?? d.id,
      focus: info.days[d.id]?.focus ?? '',
      ...(d.met ? { met: d.met } : {}),
      ...(d.type ? { type: d.type } : {}),
      exercises: d.exercises.map((e) => ({
        name: text.exercises[e.id],
        sets: e.sets,
        reps: fillUnits(e.reps, text.units),
        restSec: e.restSec,
        ...(e.pushupNote ? { note: text.pushupNote } : {}),
        ...(TEMPLATE_REFS[e.id] ? { ref: TEMPLATE_REFS[e.id] as string } : {}),
        ...(e.minutes ? { minutes: e.minutes } : {}),
      })),
    })),
  };
}
