/**
 * Træningsplan: et program med pas (fx Push, Pull, Ben), som brugeren gennemfører på skift.
 * Laves af coachen eller vælges blandt færdige skabeloner (virker uden AI).
 */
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
  return { name, sets, reps, restSec: int(o.restSec, 0, 600) ?? 90, ...(note ? { note } : {}) };
}

/** Læser og validerer en plan fra AI'en eller fra lageret. Ugyldig plan giver null. */
export function parsePlan(raw: unknown, now: Date = new Date()): TrainingPlan | null {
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
    name: str(o.name, 60) || 'Min træningsplan',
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

const ex = (name: string, sets: number, reps: string, restSec: number, note?: string): PlanExercise => ({
  name,
  sets,
  reps,
  restSec,
  ...(note ? { note } : {}),
});

type Template = Omit<TrainingPlan, 'createdAt'> & { id: string };

export const TEMPLATES: Template[] = [
  {
    id: 'beginner-fullbody',
    name: 'Begynder – helkrop',
    level: 'beginner',
    goal: 'muscle',
    daysPerWeek: 3,
    equipment: 'gym',
    notes: 'Skift mellem A og B, fx mandag, onsdag og fredag. Læg lidt vægt på, når du klarer alle gentagelser.',
    days: [
      {
        id: 'a',
        name: 'Helkrop A',
        focus: 'Ben, bryst og ryg',
        exercises: [
          ex('Squat', 3, '8–10', 120),
          ex('Bænkpres', 3, '8–10', 120),
          ex('Siddende kabelroning', 3, '10–12', 90),
          ex('Rumænsk dødløft', 2, '10', 120),
          ex('Planke', 3, '30 sek', 60),
        ],
      },
      {
        id: 'b',
        name: 'Helkrop B',
        focus: 'Ben, skuldre og ryg',
        exercises: [
          ex('Benpres', 3, '10–12', 90),
          ex('Skulderpres med håndvægte', 3, '8–10', 90),
          ex('Lat pulldown', 3, '10–12', 90),
          ex('Hip thrust', 3, '10', 90),
          ex('Dead bug', 3, '10', 60),
        ],
      },
    ],
  },
  {
    id: 'upper-lower',
    name: 'Overkrop / underkrop',
    level: 'intermediate',
    goal: 'muscle',
    daysPerWeek: 4,
    equipment: 'gym',
    notes: 'Fx mandag og torsdag overkrop, tirsdag og fredag underkrop.',
    days: [
      {
        id: 'upper',
        name: 'Overkrop',
        focus: 'Bryst, ryg, skuldre og arme',
        exercises: [
          ex('Bænkpres', 4, '6–8', 150),
          ex('Roning med stang', 4, '6–8', 150),
          ex('Skulderpres med håndvægte', 3, '8–10', 120),
          ex('Lat pulldown', 3, '10–12', 90),
          ex('Biceps curl', 2, '10–12', 60),
          ex('Triceps pushdown', 2, '10–12', 60),
        ],
      },
      {
        id: 'lower',
        name: 'Underkrop',
        focus: 'Lår, baller, læg og mave',
        exercises: [
          ex('Squat', 4, '6–8', 180),
          ex('Rumænsk dødløft', 3, '8–10', 150),
          ex('Benpres', 3, '10–12', 120),
          ex('Lårcurl', 3, '10–12', 90),
          ex('Lægpres', 3, '12–15', 60),
          ex('Hængende benløft', 3, '10–12', 60),
        ],
      },
    ],
  },
  {
    id: 'ppl',
    name: 'Push / pull / legs',
    level: 'advanced',
    goal: 'muscle',
    daysPerWeek: 6,
    equipment: 'gym',
    notes: 'Kør rækkefølgen 1–2 gange om ugen (3 eller 6 dage). Hold mindst én hviledag.',
    days: [
      {
        id: 'push',
        name: 'Push',
        focus: 'Bryst, skuldre og triceps',
        exercises: [
          ex('Bænkpres', 4, '6–8', 150),
          ex('Skråbænkspres med håndvægte', 3, '8–10', 120),
          ex('Skulderpres', 3, '8–10', 120),
          ex('Sidehæv', 3, '12–15', 60),
          ex('Triceps pushdown', 3, '10–12', 60),
          ex('Triceps over hovedet', 2, '12', 60),
        ],
      },
      {
        id: 'pull',
        name: 'Pull',
        focus: 'Ryg og biceps',
        exercises: [
          ex('Dødløft', 3, '5', 180),
          ex('Pull-ups (eller lat pulldown)', 3, '6–10', 120),
          ex('Roning med stang', 3, '8–10', 120),
          ex('Face pulls', 3, '12–15', 60),
          ex('Biceps curl', 3, '10–12', 60),
          ex('Hammer curl', 2, '12', 60),
        ],
      },
      {
        id: 'legs',
        name: 'Legs',
        focus: 'Lår, baller og læg',
        exercises: [
          ex('Squat', 4, '6–8', 180),
          ex('Rumænsk dødløft', 3, '8–10', 150),
          ex('Bulgarsk split squat', 3, '10 pr. ben', 90),
          ex('Lårcurl', 3, '10–12', 90),
          ex('Lægpres', 4, '12–15', 60),
        ],
      },
    ],
  },
  {
    id: 'home',
    name: 'Hjemme uden udstyr',
    level: 'beginner',
    goal: 'fitness',
    daysPerWeek: 3,
    equipment: 'none',
    notes: 'Kan laves i stuen. Gør øvelserne lettere eller sværere efter behov.',
    days: [
      {
        id: 'home',
        name: 'Helkrop hjemme',
        focus: 'Hele kroppen',
        exercises: [
          ex('Squats', 3, '15', 60),
          ex('Armbøjninger', 3, '8–15', 60, 'Evt. på knæ eller mod en bordkant'),
          ex('Lunges', 3, '10 pr. ben', 60),
          ex('Glute bridge', 3, '15', 60),
          ex('Planke', 3, '30–45 sek', 45),
          ex('Superman', 3, '12', 45),
        ],
      },
    ],
  },
  {
    id: 'balance',
    name: 'Styrke og balance',
    level: 'beginner',
    goal: 'health',
    daysPerWeek: 2,
    equipment: 'home',
    notes: 'God til seniorer og til at komme i gang. Hav altid noget stabilt at holde fast i.',
    days: [
      {
        id: 'balance',
        name: 'Styrke og balance',
        focus: 'Ben, balance og overkrop',
        exercises: [
          ex('Rejse-sætte-sig fra stol', 3, '10', 90),
          ex('Armbøjninger mod væg', 3, '10', 60),
          ex('Tåhævninger med støtte', 3, '12', 60),
          ex('Stå på ét ben med støtte', 3, '20–30 sek pr. ben', 45),
          ex('Gang på linje (hæl mod tå)', 3, '10 skridt', 45),
          ex('Roning med elastik', 3, '12', 60),
        ],
      },
    ],
  },
];

export function planFromTemplate(id: string, now: Date = new Date()): TrainingPlan | null {
  const template = TEMPLATES.find((t) => t.id === id);
  if (!template) return null;
  const { id: _id, ...plan } = template;
  return { ...plan, createdAt: now.toISOString() };
}
