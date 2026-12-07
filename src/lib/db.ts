import * as SQLite from 'expo-sqlite';

import { rowToEntry, type WorkoutEntry, type WorkoutRow } from './training/training';

/**
 * Lokal database til træningshistorik, træningsplan og igangværende træning.
 * SQLite, fordi historikken vokser over tid – det krypterede nøglelager (SecureStore)
 * er kun til små værdier som nøglen og profilen.
 */

const DB_NAME = 'fitforall.db';
/** Hæv tallet og tilføj et trin i migrate(), når tabellerne ændres. */
const SCHEMA_VERSION = 3;

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function migrate(db: SQLite.SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version >= SCHEMA_VERSION) return;
  if (version < 1) {
    await db.execAsync(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS workouts (
        id TEXT PRIMARY KEY NOT NULL,
        date TEXT NOT NULL,
        time TEXT NOT NULL,
        name TEXT NOT NULL,
        type TEXT NOT NULL,
        minutes INTEGER NOT NULL,
        met REAL NOT NULL,
        kcal INTEGER,
        source TEXT NOT NULL,
        exercises TEXT NOT NULL,
        plan_day TEXT
      );
      CREATE INDEX IF NOT EXISTS idx_workouts_date ON workouts(date);
      CREATE TABLE IF NOT EXISTS kv (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);
    `);
  }
  if (version < 2) {
    // Dage med aktivitet (mad eller træning) – til "dage i træk".
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS active_days (date TEXT PRIMARY KEY NOT NULL);
      INSERT OR IGNORE INTO active_days (date) SELECT DISTINCT date FROM workouts;
    `);
  }
  if (version < 3) {
    // GPS-ture: ruten og opsummeringen hører til en træning i workouts.
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS routes (
        workout_id TEXT PRIMARY KEY NOT NULL,
        kind TEXT NOT NULL,
        track TEXT NOT NULL,
        summary TEXT NOT NULL
      );
    `);
  }
  await db.execAsync(`PRAGMA user_version = ${SCHEMA_VERSION}`);
}

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
      await migrate(db);
      return db;
    });
  }
  return dbPromise;
}

/** Sletter hele databasen (bruges af "Slet alle mine data"). Næste getDb() laver en ny, tom. */
export async function deleteDatabase(): Promise<void> {
  if (dbPromise) {
    const db = await dbPromise.catch(() => null);
    dbPromise = null;
    await db?.closeAsync().catch(() => {});
  }
  await SQLite.deleteDatabaseAsync(DB_NAME);
}

/* ---------- Træning ---------- */

export async function insertWorkouts(entries: WorkoutEntry[]): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    for (const e of entries) {
      await db.runAsync(
        `INSERT OR REPLACE INTO workouts (id, date, time, name, type, minutes, met, kcal, source, exercises, plan_day)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        e.id,
        e.date,
        e.time,
        e.name,
        e.type,
        e.minutes,
        e.met,
        e.kcal,
        e.source,
        JSON.stringify(e.exercises),
        e.planDayId,
      );
    }
  });
}

export async function deleteWorkout(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM workouts WHERE id = ?', id);
  await db.runAsync('DELETE FROM routes WHERE workout_id = ?', id);
}

/** Alle træninger fra og med `from` til og med `to` ("YYYY-MM-DD"), ældste først. */
export async function workoutsBetween(from: string, to: string): Promise<WorkoutEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<WorkoutRow>(
    'SELECT * FROM workouts WHERE date >= ? AND date <= ? ORDER BY date, time',
    from,
    to,
  );
  return rows.map(rowToEntry).filter((e): e is WorkoutEntry => e !== null);
}

/** Seneste træninger med en bestemt øvelse – til "Sidst: 3×8 @ 80 kg". */
export async function recentWorkoutsWithExercises(limit = 60): Promise<WorkoutEntry[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<WorkoutRow>(
    "SELECT * FROM workouts WHERE exercises != '[]' ORDER BY date DESC, time DESC LIMIT ?",
    limit,
  );
  return rows.map(rowToEntry).filter((e): e is WorkoutEntry => e !== null);
}

/* ---------- GPS-ture ---------- */

export interface RouteRow {
  workout_id: string;
  kind: string;
  track: string;
  summary: string;
}

export async function saveRoute(row: RouteRow): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO routes (workout_id, kind, track, summary) VALUES (?, ?, ?, ?)',
    row.workout_id,
    row.kind,
    row.track,
    row.summary,
  );
}

export async function getRoute(workoutId: string): Promise<RouteRow | null> {
  const db = await getDb();
  return (await db.getFirstAsync<RouteRow>('SELECT * FROM routes WHERE workout_id = ?', workoutId)) ?? null;
}

/** Alle ture af én slags (til rekorder og statistik), nyeste først. */
export async function routeSummaries(): Promise<{ workout_id: string; kind: string; summary: string; date: string }[]> {
  const db = await getDb();
  return db.getAllAsync(
    'SELECT r.workout_id, r.kind, r.summary, w.date FROM routes r JOIN workouts w ON w.id = r.workout_id ORDER BY w.date DESC, w.time DESC',
  );
}

/** Har brugeren nogensinde logget en træning / optaget en tur? (billigt opslag til guiden) */
export async function hasAnyRow(table: 'workouts' | 'routes'): Promise<boolean> {
  const db = await getDb();
  return (await db.getFirstAsync(`SELECT 1 FROM ${table} LIMIT 1`)) !== null;
}

/* ---------- Små værdier (plan, igangværende træning) ---------- */

export async function getValue(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>('SELECT value FROM kv WHERE key = ?', key);
  return row?.value ?? null;
}

export async function setValue(key: string, value: string | null): Promise<void> {
  const db = await getDb();
  if (value === null) await db.runAsync('DELETE FROM kv WHERE key = ?', key);
  else await db.runAsync('INSERT OR REPLACE INTO kv (key, value) VALUES (?, ?)', key, value);
}

/* ---------- Aktive dage (stime) ---------- */

export async function markActiveDay(date: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('INSERT OR IGNORE INTO active_days (date) VALUES (?)', date);
}

/** De seneste aktive dage, nyeste først. */
export async function activeDays(limit = 400): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ date: string }>('SELECT date FROM active_days ORDER BY date DESC LIMIT ?', limit);
  return rows.map((r) => r.date);
}
