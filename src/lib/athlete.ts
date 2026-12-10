/**
 * Atletprofil: de tal, der betyder noget for hver sport, regnet ud fra brugerens egne data.
 * Ren logik uden telefon-afhængigheder.
 */
import type { PersonalRecord as GpsRecord, RecordActivity, RecordKey } from './gps/records';
import type { Sport } from './sports';
import type { WorkoutEntry } from './training/training';

export type AthleteStat =
  | { kind: 'record'; key: RecordKey; record: GpsRecord }
  | { kind: 'km30'; meters: number }
  | { kind: 'sessions30'; count: number }
  | { kind: 'minutes30'; minutes: number }
  | { kind: 'lift'; name: string; kg: number };

const GPS_KIND: Partial<Record<Sport, RecordActivity['kind']>> = { running: 'run', cycling: 'ride', walking: 'walk' };
const GPS_RECORDS: Partial<Record<Sport, RecordKey[]>> = {
  running: ['run5k', 'run10k', 'runLongest'],
  cycling: ['ride10k', 'rideLongest'],
  walking: ['walkLongest'],
};

/** Datoen for 30 dage siden ("YYYY-MM-DD"), set fra `today`. */
export function daysAgo(today: string, days: number): string {
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/** Tungeste sæt pr. øvelse (navnet som først skrevet), tungeste først. */
export function topLifts(workouts: WorkoutEntry[], count = 3): { name: string; kg: number }[] {
  const best = new Map<string, { name: string; kg: number }>();
  for (const w of workouts) {
    for (const ex of w.exercises) {
      const key = ex.name.trim().toLowerCase();
      const kg = Math.max(0, ...ex.sets.map((s) => s.kg));
      if (kg <= 0) continue;
      const prev = best.get(key);
      if (!prev || kg > prev.kg) best.set(key, { name: prev?.name ?? ex.name.trim(), kg });
    }
  }
  return [...best.values()].sort((a, b) => b.kg - a.kg).slice(0, count);
}

/** Passer træningens navn til sporten? `names` = sportens navne på alle sprog + nøgleord. */
export function matchesSport(workout: Pick<WorkoutEntry, 'name'>, names: string[]): boolean {
  const n = workout.name.trim().toLowerCase();
  return names.some((x) => {
    const k = x.trim().toLowerCase();
    return k !== '' && (n === k || n.includes(k));
  });
}

export interface AthleteInput {
  sport: Sport;
  today: string;
  /** Træninger de seneste 90 dage. */
  workouts: WorkoutEntry[];
  activities: RecordActivity[];
  records: GpsRecord[];
  /** Sportens navne og nøgleord (alle sprog), til at finde dens træninger. */
  names: string[];
}

/** Op til 4 tal for sporten. Tom liste = intet at vise endnu. */
export function athleteStats({ sport, today, workouts, activities, records, names }: AthleteInput): AthleteStat[] {
  const from30 = daysAgo(today, 30);
  const recent = workouts.filter((w) => w.date >= from30 && w.date <= today);
  const stats: AthleteStat[] = [];

  const gpsKind = GPS_KIND[sport];
  if (gpsKind) {
    for (const key of GPS_RECORDS[sport] ?? []) {
      const record = records.find((r) => r.key === key);
      if (record) stats.push({ kind: 'record', key, record });
    }
    const meters = activities.filter((a) => a.kind === gpsKind && a.date >= from30 && a.date <= today).reduce((s, a) => s + a.distanceM, 0);
    if (meters > 0) stats.push({ kind: 'km30', meters });
    return stats.slice(0, 4);
  }

  if (sport === 'strength' || sport === 'crossfit') {
    const strength = workouts.filter((w) => w.type === 'strength' || matchesSport(w, names));
    for (const lift of topLifts(strength)) stats.push({ kind: 'lift', ...lift });
    const sessions = recent.filter((w) => w.type === 'strength' || matchesSport(w, names)).length;
    if (sessions > 0) stats.push({ kind: 'sessions30', count: sessions });
    return stats.slice(0, 4);
  }

  // Svømning, boksning, fodbold, yoga: pas og minutter de seneste 30 dage.
  const mine = recent.filter((w) => matchesSport(w, names));
  if (mine.length > 0) {
    stats.push({ kind: 'sessions30', count: mine.length });
    stats.push({ kind: 'minutes30', minutes: mine.reduce((s, w) => s + w.minutes, 0) });
  }
  return stats;
}
