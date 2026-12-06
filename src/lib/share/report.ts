/**
 * Rapport fra klient til træner. Klienten vælger selv, hvilke dele der kommer med.
 * Ingen billeder, ingen ruter på kort og aldrig AI-nøglen – kun tal og navne.
 */
import type { ActivityKind } from '../gps/track';
import { SPORTS, type Sport } from '../sports';
import type { WorkoutEntry } from '../training/training';

export const REPORT_PARTS = ['training', 'trips', 'activity', 'body', 'food', 'goal'] as const;
export type ReportPart = (typeof REPORT_PARTS)[number];

export const REPORT_PERIODS = [7, 14, 30] as const;

export interface ReportWorkout {
  date: string;
  name: string;
  type: string;
  minutes: number;
  kcal: number | null;
  /** Øvelser med sæt som [gentagelser, kg]. */
  exercises?: { name: string; sets: [number, number][] }[];
}

export interface ReportTrip {
  date: string;
  kind: ActivityKind;
  distanceM: number;
  movingSec: number;
  climbM: number;
}

export interface ClientReport {
  clientId: string;
  name: string;
  createdDate: string;
  days: number;
  parts: ReportPart[];
  sports?: Sport[];
  training?: { planName: string | null; workouts: ReportWorkout[] };
  trips?: { list: ReportTrip[]; records: { key: string; value: number; unit: 'seconds' | 'meters'; date: string }[] };
  activity?: { activeDays: number; minutes: number; kcal: number; sessions: number; byType: Record<string, number> };
  body?: { weightKg: number; ageYears: number; heightCm: number; sex: 'male' | 'female' };
  food?: { perDay: { date: string; kcal: number; proteinG: number }[] };
  goal?: { kind: string; target: number; done: number };
}

export interface ReportInput {
  clientId: string;
  name: string;
  today: string;
  days: number;
  parts: ReportPart[];
  sports: Sport[];
  planName: string | null;
  workouts: WorkoutEntry[];
  trips: ReportTrip[];
  records: { key: string; value: number; unit: 'seconds' | 'meters'; date: string }[];
  body: ClientReport['body'] | null;
  foodDays: { date: string; kcal: number; proteinG: number }[];
  goal: ClientReport['goal'] | null;
}

/** Bygger rapporten ud fra de valgte dele – intet andet kommer med. */
export function buildReport(input: ReportInput): ClientReport {
  const has = (p: ReportPart) => input.parts.includes(p);
  const report: ClientReport = {
    clientId: input.clientId,
    name: input.name.trim().slice(0, 40) || '–',
    createdDate: input.today,
    days: input.days,
    parts: input.parts,
  };
  if (has('activity')) {
    const byType: Record<string, number> = {};
    for (const w of input.workouts) byType[w.type] = (byType[w.type] ?? 0) + w.minutes;
    report.sports = input.sports;
    report.activity = {
      activeDays: new Set(input.workouts.map((w) => w.date)).size,
      minutes: input.workouts.reduce((s, w) => s + w.minutes, 0),
      kcal: input.workouts.reduce((s, w) => s + (w.kcal ?? 0), 0),
      sessions: input.workouts.length,
      byType,
    };
  }
  if (has('training')) {
    report.training = {
      planName: input.planName,
      workouts: input.workouts.map((w) => ({
        date: w.date,
        name: w.name,
        type: w.type,
        minutes: w.minutes,
        kcal: w.kcal,
        ...(w.exercises.length > 0
          ? { exercises: w.exercises.map((e) => ({ name: e.name, sets: e.sets.map((s) => [s.reps, s.kg] as [number, number]) })) }
          : {}),
      })),
    };
  }
  if (has('trips')) report.trips = { list: input.trips, records: input.records };
  if (has('body') && input.body) report.body = input.body;
  if (has('food')) report.food = { perDay: input.foodDays };
  if (has('goal') && input.goal) report.goal = input.goal;
  return report;
}

const num = (v: unknown, min = 0, max = 1e7) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : null);
const str = (v: unknown, max = 80) => (typeof v === 'string' ? v.slice(0, max) : null);
const date = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);

/** Læser og renser en modtaget rapport. Ukendte eller ugyldige felter smides væk. */
export function readReportPayload(data: unknown): ClientReport | null {
  if (typeof data !== 'object' || data === null) return null;
  const o = data as Record<string, unknown>;
  const clientId = str(o.clientId, 40);
  const createdDate = date(o.createdDate);
  const days = num(o.days, 1, 366);
  if (!clientId || !createdDate || days === null) return null;
  const parts = (Array.isArray(o.parts) ? o.parts : []).filter((p): p is ReportPart => REPORT_PARTS.includes(p as ReportPart));
  const r: ClientReport = { clientId, name: str(o.name, 40) || '–', createdDate, days, parts };

  if (Array.isArray(o.sports)) r.sports = o.sports.filter((s): s is Sport => SPORTS.includes(s as Sport));

  const a = o.activity as Record<string, unknown> | undefined;
  if (a && typeof a === 'object') {
    const byType: Record<string, number> = {};
    if (a.byType && typeof a.byType === 'object')
      for (const [k, v] of Object.entries(a.byType as Record<string, unknown>)) if (num(v) !== null) byType[k.slice(0, 20)] = num(v)!;
    r.activity = {
      activeDays: num(a.activeDays, 0, 366) ?? 0,
      minutes: num(a.minutes) ?? 0,
      kcal: num(a.kcal) ?? 0,
      sessions: num(a.sessions, 0, 10_000) ?? 0,
      byType,
    };
  }

  const t = o.training as Record<string, unknown> | undefined;
  if (t && typeof t === 'object' && Array.isArray(t.workouts)) {
    r.training = {
      planName: str(t.planName, 60),
      workouts: t.workouts
        .slice(0, 500)
        .map((w): ReportWorkout | null => {
          const x = w as Record<string, unknown>;
          const d = date(x.date);
          const name = str(x.name, 60);
          const minutes = num(x.minutes, 0, 1440);
          if (!d || !name || minutes === null) return null;
          const exercises = Array.isArray(x.exercises)
            ? x.exercises.slice(0, 30).flatMap((e) => {
                const ex = e as Record<string, unknown>;
                const n = str(ex.name, 60);
                if (!n || !Array.isArray(ex.sets)) return [];
                const sets = ex.sets
                  .slice(0, 20)
                  .filter((s): s is [number, number] => Array.isArray(s) && num(s[0], 0, 1000) !== null && num(s[1], 0, 1000) !== null);
                return [{ name: n, sets }];
              })
            : undefined;
          return {
            date: d,
            name,
            type: str(x.type, 20) ?? 'other',
            minutes,
            kcal: num(x.kcal),
            ...(exercises && exercises.length ? { exercises } : {}),
          };
        })
        .filter((w): w is ReportWorkout => w !== null),
    };
  }

  const tr = o.trips as Record<string, unknown> | undefined;
  if (tr && typeof tr === 'object' && Array.isArray(tr.list)) {
    const kinds: ActivityKind[] = ['run', 'ride', 'walk'];
    r.trips = {
      list: tr.list
        .slice(0, 500)
        .map((x) => x as Record<string, unknown>)
        .filter((x) => date(x.date) && kinds.includes(x.kind as ActivityKind) && num(x.distanceM) !== null)
        .map((x) => ({
          date: x.date as string,
          kind: x.kind as ActivityKind,
          distanceM: num(x.distanceM)!,
          movingSec: num(x.movingSec) ?? 0,
          climbM: num(x.climbM) ?? 0,
        })),
      records: (Array.isArray(tr.records) ? tr.records : [])
        .slice(0, 20)
        .map((x) => x as Record<string, unknown>)
        .filter((x) => str(x.key, 20) && num(x.value) !== null && (x.unit === 'seconds' || x.unit === 'meters') && date(x.date))
        .map((x) => ({ key: x.key as string, value: x.value as number, unit: x.unit as 'seconds' | 'meters', date: x.date as string })),
    };
  }

  const b = o.body as Record<string, unknown> | undefined;
  if (b && typeof b === 'object') {
    const w = num(b.weightKg, 20, 400);
    const age = num(b.ageYears, 10, 120);
    const h = num(b.heightCm, 80, 260);
    if (w !== null && age !== null && h !== null)
      r.body = { weightKg: w, ageYears: age, heightCm: h, sex: b.sex === 'female' ? 'female' : 'male' };
  }

  const f = o.food as Record<string, unknown> | undefined;
  if (f && typeof f === 'object' && Array.isArray(f.perDay)) {
    r.food = {
      perDay: f.perDay
        .slice(0, 366)
        .map((x) => x as Record<string, unknown>)
        .filter((x) => date(x.date) && num(x.kcal, 0, 20_000) !== null)
        .map((x) => ({ date: x.date as string, kcal: x.kcal as number, proteinG: num(x.proteinG, 0, 1000) ?? 0 })),
    };
  }

  const g = o.goal as Record<string, unknown> | undefined;
  if (g && typeof g === 'object' && str(g.kind, 10) && num(g.target) !== null)
    r.goal = { kind: g.kind as string, target: g.target as number, done: num(g.done) ?? 0 };

  return r;
}
