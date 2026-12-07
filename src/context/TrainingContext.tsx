import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import {
  deleteWorkout,
  getValue,
  insertWorkouts,
  markActiveDay,
  recentWorkoutsWithExercises,
  setValue,
  workoutsBetween,
} from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { storeInLibrary } from '@/lib/share/library';
import { clearChunked, loadChunked } from '@/lib/secure-chunks';
import { parseActive, type ActiveWorkout } from '@/lib/training/active';
import { parsePlan, type TrainingPlan } from '@/lib/training/plan';
import {
  parseStoredTraining,
  toWorkoutEntries,
  type Workout,
  type WorkoutEntry,
} from '@/lib/training/training';

const LEGACY_KEY = 'training_v1';
const PLAN_KEY = 'training_plan';
const ACTIVE_KEY = 'active_workout';

interface TrainingValue {
  ready: boolean;
  /** Kun dagens træning. */
  entries: WorkoutEntry[];
  /** Tæller op ved hver ændring, så kalender og rapport ved, at de skal hente igen. */
  revision: number;
  /** weightKg bruges til forbrændingen; null = vægt mangler. */
  addWorkouts: (
    workouts: Workout[],
    weightKg: number | null,
    source: WorkoutEntry['source'],
    planDayId?: string | null,
  ) => Promise<WorkoutEntry[]>;
  removeWorkout: (id: string) => Promise<void>;
  /** Gem en rettet træning (fx ny varighed). */
  updateWorkout: (entry: WorkoutEntry) => Promise<void>;
  /** Historik fra og med `from` til og med `to`, ældste først. */
  loadRange: (from: string, to: string) => Promise<WorkoutEntry[]>;
  /** Seneste styrketræninger (ældste først) – til "Sidst: …" og forslag til kg. */
  loadRecentStrength: () => Promise<WorkoutEntry[]>;
  plan: TrainingPlan | null;
  setPlan: (plan: TrainingPlan | null) => void;
  active: ActiveWorkout | null;
  setActive: (active: ActiveWorkout | null) => void;
  /** Sikker ændring af passet i gang – brug den til flueben, kg og gentagelser. */
  updateActive: (fn: (a: ActiveWorkout) => ActiveWorkout) => void;
  /** Start et nyt pas – men kun hvis der ikke allerede er et i gang (overskriver aldrig). */
  startActiveIfNone: (a: ActiveWorkout) => void;
}

const TrainingContext = createContext<TrainingValue | null>(null);

/** Gamle data (før databasen) flyttes over én gang og slettes derefter. */
async function migrateLegacy(): Promise<void> {
  const raw = await loadChunked(LEGACY_KEY);
  if (raw === null) return;
  const legacy = parseStoredTraining(raw, todayKey());
  if (legacy && legacy.entries.length > 0) await insertWorkouts(legacy.entries);
  await clearChunked(LEGACY_KEY);
}

/**
 * Træning: historik i databasen (SQLite), træningsplan og igangværende pas.
 * Data ligger kun på telefonen.
 */
export function TrainingProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [recent, setRecent] = useState<WorkoutEntry[]>([]);
  const [revision, setRevision] = useState(0);
  const [plan, setPlanState] = useState<TrainingPlan | null>(null);
  const planRef = useRef<TrainingPlan | null>(null);
  const [active, setActiveState] = useState<ActiveWorkout | null>(null);
  // Altid den nyeste udgave af passet, så hurtige tryk bygger videre på hinanden og ikke overskriver.
  const activeRef = useRef<ActiveWorkout | null>(null);

  useEffect(() => {
    (async () => {
      // Hvert trin for sig: går ét galt, indlæses resten stadig. Især passet i gang må aldrig
      // forsvinde, for så ville skærmen starte et nyt, tomt pas oven i det gemte.
      try {
        const a = parseActive(await getValue(ACTIVE_KEY));
        activeRef.current = a;
        setActiveState(a);
      } catch {
        // Intet gemt pas.
      }
      try {
        const stored = parsePlan(JSON.parse((await getValue(PLAN_KEY)) ?? 'null'));
        planRef.current = stored;
        setPlanState(stored);
      } catch {
        // Ingen plan.
      }
      try {
        await migrateLegacy().catch(() => undefined);
        const today = todayKey();
        setRecent(await workoutsBetween(today, today));
      } catch {
        // Kan databasen ikke åbnes, kører appen videre uden historik.
      } finally {
        setReady(true);
      }
    })();
  }, []);

  const addWorkouts = useCallback<TrainingValue['addWorkouts']>(async (workouts, weightKg, source, planDayId = null) => {
    const newEntries = toWorkoutEntries(workouts, weightKg, source, new Date(), planDayId);
    setRecent((prev) => [...prev, ...newEntries]);
    setRevision((r) => r + 1);
    await insertWorkouts(newEntries).catch(() => undefined);
    await markActiveDay(todayKey()).catch(() => undefined);
    return newEntries;
  }, []);

  const removeWorkout = useCallback(async (id: string) => {
    setRecent((prev) => prev.filter((e) => e.id !== id));
    setRevision((r) => r + 1);
    await deleteWorkout(id).catch(() => undefined);
  }, []);

  const updateWorkout = useCallback(async (entry: WorkoutEntry) => {
    setRecent((prev) => prev.map((e) => (e.id === entry.id ? entry : e)));
    setRevision((r) => r + 1);
    // INSERT OR REPLACE: samme id overskriver den gamle række.
    await insertWorkouts([entry]).catch(() => undefined);
  }, []);

  const setPlan = useCallback((p: TrainingPlan | null) => {
    // Den gamle plan gemmes under "Mine planer", så den kan genbruges eller deles senere.
    const previous = planRef.current;
    if (previous && previous !== p) storeInLibrary('training', previous, previous.name, todayKey()).catch(() => undefined);
    planRef.current = p;
    setPlanState(p);
    setValue(PLAN_KEY, p ? JSON.stringify(p) : null).catch(() => undefined);
  }, []);

  const setActive = useCallback((a: ActiveWorkout | null) => {
    activeRef.current = a;
    setActiveState(a);
    setValue(ACTIVE_KEY, a ? JSON.stringify(a) : null).catch(() => undefined);
  }, []);

  /** Ret passet ud fra den nyeste udgave (ikke den, skærmen viste ved sidste tegning). */
  const updateActive = useCallback(
    (fn: (a: ActiveWorkout) => ActiveWorkout) => {
      const cur = activeRef.current;
      if (!cur) return;
      const next = fn(cur);
      if (next !== cur) setActive(next);
    },
    [setActive],
  );

  const startActiveIfNone = useCallback(
    (a: ActiveWorkout) => {
      if (!activeRef.current) setActive(a);
    },
    [setActive],
  );

  const value = useMemo<TrainingValue>(() => {
    const today = todayKey();
    return {
      ready,
      entries: recent.filter((e) => e.date === today),
      revision,
      addWorkouts,
      removeWorkout,
      updateWorkout,
      loadRange: (from, to) => workoutsBetween(from, to).catch(() => []),
      loadRecentStrength: () =>
        recentWorkoutsWithExercises()
          .then((list) => list.reverse())
          .catch(() => []),
      plan,
      setPlan,
      active,
      setActive,
      updateActive,
      startActiveIfNone,
    };
  }, [ready, recent, revision, addWorkouts, removeWorkout, updateWorkout, plan, setPlan, active, setActive, updateActive, startActiveIfNone]);

  return <TrainingContext.Provider value={value}>{children}</TrainingContext.Provider>;
}

export function useTraining(): TrainingValue {
  const value = useContext(TrainingContext);
  if (!value) throw new Error('useTraining skal bruges inde i TrainingProvider');
  return value;
}
