import { getRoute, getValue, routeSummaries, saveRoute, setValue } from '../db';
import type { RecordActivity } from './records';
import { decodeTrack, encodeTrack, thin, type ActivityKind, type Split, type Track } from './track';

/** Det, der gemmes om en tur ud over selve ruten. */
export interface RouteSummary {
  kind: ActivityKind;
  name: string;
  date: string;
  time: string;
  distanceM: number;
  movingSec: number;
  elapsedSec: number;
  climbM: number;
  splits: Split[];
  kcal: number | null;
  met: number;
}

export async function storeRoute(workoutId: string, track: Track, summary: RouteSummary): Promise<void> {
  await saveRoute({
    workout_id: workoutId,
    kind: summary.kind,
    track: encodeTrack(thin(track)),
    summary: JSON.stringify(summary),
  });
}

export async function loadRoute(workoutId: string): Promise<{ track: Track; summary: RouteSummary } | null> {
  const row = await getRoute(workoutId);
  if (!row) return null;
  try {
    return { track: decodeTrack(row.track), summary: JSON.parse(row.summary) as RouteSummary };
  } catch {
    return null;
  }
}

/* ---------- Igangværende tur (så intet går tabt, hvis appen lukkes) ---------- */

const ACTIVE_KEY = 'gps_active';

export interface ActiveRecording {
  kind: ActivityKind;
  track: Track;
  /** Millisekunder optaget i tidligere stykker (før seneste pause). */
  accumulatedMs: number;
}

export async function saveActiveRecording(a: ActiveRecording | null): Promise<void> {
  await setValue(ACTIVE_KEY, a ? JSON.stringify({ kind: a.kind, accumulatedMs: a.accumulatedMs, track: encodeTrack(a.track) }) : null);
}

export async function loadActiveRecording(): Promise<ActiveRecording | null> {
  const raw = await getValue(ACTIVE_KEY);
  if (!raw) return null;
  try {
    const o = JSON.parse(raw) as { kind: ActivityKind; accumulatedMs: number; track: string };
    const track = decodeTrack(o.track);
    if (track.flat().length === 0) return null;
    return { kind: o.kind, accumulatedMs: o.accumulatedMs, track };
  } catch {
    return null;
  }
}

/** Alle ture i kort form til rekorder – ældste først. */
export async function loadRecordActivities(): Promise<RecordActivity[]> {
  const rows = await routeSummaries();
  const out: RecordActivity[] = [];
  for (const r of rows) {
    try {
      const s = JSON.parse(r.summary) as RouteSummary;
      out.push({ id: r.workout_id, kind: s.kind, date: r.date, distanceM: s.distanceM, climbM: s.climbM, splits: s.splits ?? [] });
    } catch {
      // Ødelagt række springes over.
    }
  }
  return out.reverse();
}

/** De nyeste gemte ture med navn – til "Gå turen igen". */
export interface SavedRoute {
  id: string;
  name: string;
  kind: ActivityKind;
  date: string;
  distanceM: number;
}

export async function loadSavedRoutes(limit = 5): Promise<SavedRoute[]> {
  const rows = await routeSummaries();
  const out: SavedRoute[] = [];
  for (const r of rows) {
    try {
      const s = JSON.parse(r.summary) as RouteSummary;
      out.push({ id: r.workout_id, name: s.name, kind: s.kind, date: r.date, distanceM: s.distanceM });
    } catch {
      // Ødelagt række springes over.
    }
  }
  // routeSummaries giver nyeste først (loadRecordActivities vender den om).
  return out.slice(0, limit);
}
