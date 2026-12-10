/**
 * Øvelsesbibliotek fra free-exercise-db (public domain): navn, muskler, udstyr,
 * instruktioner (engelsk). Billederne er slået fra, se EXERCISE_IMAGES_ENABLED.
 */
import type { ExerciseId, PlanExercise } from '../training/plan';

export const MUSCLES = [
  'abdominals', 'abductors', 'adductors', 'biceps', 'calves', 'chest', 'forearms', 'glutes',
  'hamstrings', 'lats', 'lower back', 'middle back', 'neck', 'quadriceps', 'shoulders', 'traps', 'triceps',
] as const;
export type Muscle = (typeof MUSCLES)[number];

interface RawExercise {
  id: string;
  n: string;
  p: string[];
  s: string[];
  q: string;
  c: string;
  x: string[];
}

export interface LibraryExercise {
  id: string;
  /** Engelsk navn fra datasættet. */
  name: string;
  primary: Muscle[];
  secondary: Muscle[];
  equipment: string;
  category: string;
  /** Trin-for-trin på engelsk. */
  instructions: string[];
}

const IMAGE_BASE = 'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

/**
 * Billederne er slået fra: vedligeholderen af free-exercise-db ved ikke, hvor de
 * kommer fra, eller om de må bruges frit (issue #2 og #12). Teksten er public domain.
 * Sæt til true igen, hvis billederne får en klar licens eller skiftes ud.
 */
export const EXERCISE_IMAGES_ENABLED = false;

const isMuscle = (m: string): m is Muscle => (MUSCLES as readonly string[]).includes(m);

let cache: LibraryExercise[] | null = null;
let byId: Map<string, LibraryExercise> | null = null;

/** Indlæses først, når der er brug for den (filen er stor). */
export function allExercises(): LibraryExercise[] {
  if (!cache) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const raw = require('../../data/exercise-db.json') as RawExercise[];
    cache = raw.map((r) => ({
      id: r.id,
      name: r.n,
      primary: r.p.filter(isMuscle),
      secondary: r.s.filter(isMuscle),
      equipment: r.q,
      category: r.c,
      instructions: r.x,
    }));
    byId = new Map(cache.map((e) => [e.id, e]));
  }
  return cache;
}

export function getExercise(id: string): LibraryExercise | null {
  allExercises();
  return byId?.get(id) ?? null;
}

/** Billede 0 = startposition, 1 = slut/bund. */
export function exerciseImage(id: string, index: 0 | 1): string {
  return `${IMAGE_BASE}${encodeURIComponent(id)}/${index}.jpg`;
}

/** Søgelink til YouTube – aldrig et gættet videolink. */
export function videoSearchUrl(name: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${name} exercise form`)}`;
}

/* ---------- Find en øvelse ud fra et navn ---------- */

const STOP = new Set(['the', 'a', 'with', 'on', 'of', 'to', 'and', 'machine', 'exercise', '-']);

/** Små bogstaver, bindestreg-ord samlet, flertals-s fjernet: "Pull-Ups" → ["pullup"]. */
export function tokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/(\w)-(\w)/g, '$1$2')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w && !STOP.has(w))
    .map((w) => (w.length > 3 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w));
}

/** Almindelige navne i fitnesscentret → den "almindelige" udgave i biblioteket. */
export const ALIASES: Record<string, string> = {
  'bench press': 'Barbell_Bench_Press_-_Medium_Grip',
  'barbell bench press': 'Barbell_Bench_Press_-_Medium_Grip',
  'flat bench press': 'Barbell_Bench_Press_-_Medium_Grip',
  'incline bench press': 'Barbell_Incline_Bench_Press_-_Medium_Grip',
  'squat': 'Barbell_Squat',
  'back squat': 'Barbell_Squat',
  'deadlift': 'Barbell_Deadlift',
  'lat pulldown': 'Wide-Grip_Lat_Pulldown',
  'pullup': 'Pullups',
  'pull up': 'Pullups',
  'chinup': 'Chin-Up',
  'overhead press': 'Barbell_Shoulder_Press',
  'military press': 'Barbell_Shoulder_Press',
  'shoulder press': 'Dumbbell_Shoulder_Press',
  'cable row': 'Seated_Cable_Rows',
  'barbell row': 'Bent_Over_Barbell_Row',
  'bicep curl': 'Dumbbell_Bicep_Curl',
  'biceps curl': 'Dumbbell_Bicep_Curl',
  'tricep pushdown': 'Triceps_Pushdown',
  'leg curl': 'Lying_Leg_Curls',
  'leg extension': 'Leg_Extensions',
  'calf raise': 'Standing_Calf_Raises',
  'lateral raise': 'Side_Lateral_Raise',
  'hip thrust': 'Barbell_Hip_Thrust',
  'pushup': 'Pushups',
  'push up': 'Pushups',
  'lunge': 'Dumbbell_Lunges',
};

/**
 * Finder den øvelse i biblioteket, der ligner navnet mest (engelsk navn).
 * Kræver at mindst 60 % af ordene passer, så vi hellere viser ingenting end noget forkert.
 */
export function findExercise(name: string): LibraryExercise | null {
  const wanted = tokens(name);
  if (wanted.length === 0) return null;
  const alias = ALIASES[wanted.join(' ')];
  if (alias && getExercise(alias)) return getExercise(alias);
  const wantedSet = new Set(wanted);
  let best: { exercise: LibraryExercise; score: number } | null = null;
  for (const exercise of allExercises()) {
    const have = tokens(exercise.name);
    if (have.length === 0) continue;
    const common = have.filter((w) => wantedSet.has(w)).length;
    if (common === 0) continue;
    // Andel af begge navnes ord, der passer (Dice-koefficient).
    const score = (2 * common) / (have.length + wanted.length);
    if (!best || score > best.score || (score === best.score && have.length < tokens(best.exercise.name).length)) {
      best = { exercise, score };
    }
  }
  return best && best.score >= 0.6 ? best.exercise : null;
}

/** Faste koblinger for de færdige skabeloner. null = findes ikke i biblioteket. */
export const TEMPLATE_REFS: Record<ExerciseId, string | null> = {
  squat: 'Barbell_Squat',
  bench: 'Barbell_Bench_Press_-_Medium_Grip',
  cableRow: 'Seated_Cable_Rows',
  rdl: 'Romanian_Deadlift',
  plank: 'Plank',
  legPress: 'Leg_Press',
  dbShoulderPress: 'Dumbbell_Shoulder_Press',
  latPulldown: 'Wide-Grip_Lat_Pulldown',
  hipThrust: 'Barbell_Hip_Thrust',
  deadBug: 'Dead_Bug',
  barbellRow: 'Bent_Over_Barbell_Row',
  bicepsCurl: 'Dumbbell_Bicep_Curl',
  tricepsPushdown: 'Triceps_Pushdown',
  legCurl: 'Lying_Leg_Curls',
  calfRaise: 'Standing_Calf_Raises',
  hangingLegRaise: 'Hanging_Leg_Raise',
  inclineDbPress: 'Incline_Dumbbell_Press',
  shoulderPress: 'Barbell_Shoulder_Press',
  lateralRaise: 'Side_Lateral_Raise',
  overheadTriceps: 'Standing_Dumbbell_Triceps_Extension',
  deadlift: 'Barbell_Deadlift',
  pullups: 'Pullups',
  facePulls: 'Face_Pull',
  hammerCurl: 'Hammer_Curls',
  bulgarianSplitSquat: 'Split_Squat_with_Dumbbells',
  bodyweightSquat: 'Bodyweight_Squat',
  pushups: 'Pushups',
  lunges: 'Dumbbell_Lunges',
  gluteBridge: 'Barbell_Glute_Bridge',
  superman: 'Superman',
  chairStand: 'Chair_Squat',
  wallPushup: null,
  supportedCalfRaise: null,
  singleLegStand: null,
  heelToeWalk: null,
  bandRow: null,
  easyRun: null,
  warmupJog: null,
  intervalRun: null,
  cooldownJog: null,
  strides: "Wind_Sprints",
  sideBridge: "Side_Bridge",
  singleLegBridge: "Single_Leg_Glute_Bridge",
  stepUps: "Dumbbell_Step_Ups",
  easyRide: null,
  warmupRide: null,
  intervalRide: "Bicycling_Stationary",
  warmupSwim: null,
  swimDrills: null,
  steadySwim: null,
  intervalSwim: null,
  externalRotation: "External_Rotation_with_Band",
  ropeJumping: "Rope_Jumping",
  shadowBoxing: null,
  bagWork: null,
  mountainClimbers: "Mountain_Climbers",
  russianTwist: "Russian_Twist",
  jumpSquat: "Freehand_Jump_Squat",
  medBallSlam: "One-Arm_Medicine_Ball_Slam",
  sprints: "Single-Cone_Sprint_Drill",
  lateralBound: "Lateral_Bound",
  fastSkipping: "Fast_Skipping",
  nordicCurl: "Natural_Glute_Ham_Raise",
  gobletSquat: "Goblet_Squat",
  catStretch: "Cat_Stretch",
  childsPose: "Childs_Pose",
  downwardDog: null,
  worldsGreatest: "Worlds_Greatest_Stretch",
  hipFlexorStretch: "Kneeling_Hip_Flexor",
  hamstringStretch: "Hamstring_Stretch",
  briskWalk: null,
  kbSwing: "One-Arm_Kettlebell_Swings",
  boxJump: "Front_Box_Jump",
  burpees: null,
  kbThruster: "Kettlebell_Thruster",
  rowing: "Rowing_Stationary",
  pushPress: "Push_Press",
  frontSquat: "Front_Squat_Clean_Grip",
  sitUps: "Sit-Up",
  courtPlay: null,
  shadowSwings: null,
  teamPractice: null,
  golfRound: null,
  danceSession: null,
  hike: null,
};

/** Øvelsen i biblioteket for en øvelse i planen: fast kobling, engelsk navn eller det viste navn. */
export function resolveExercise(e: Pick<PlanExercise, 'name' | 'ref' | 'en'>): LibraryExercise | null {
  if (e.ref) {
    const exact = getExercise(e.ref);
    if (exact) return exact;
  }
  return findExercise(e.en ?? '') ?? findExercise(e.name);
}
