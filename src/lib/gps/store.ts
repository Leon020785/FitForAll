import { getRoute, getValue, saveRoute, setValue } from '../db';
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
