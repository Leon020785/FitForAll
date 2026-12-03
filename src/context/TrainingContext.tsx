import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { todayKey } from '@/lib/food-log/food-log';
import { loadChunked, saveChunked } from '@/lib/secure-chunks';
import {
  parseStoredTraining,
  serializeTraining,
  toWorkoutEntries,
  type TrainingDay,
  type Workout,
  type WorkoutEntry,
} from '@/lib/training/training';

const KEY = 'training_v1';

interface TrainingValue {
  /** Kun dagens træning. */
  entries: WorkoutEntry[];
  /** weightKg bruges til at regne forbrændingen ud; null = vægt mangler. */
  addWorkouts: (workouts: Workout[], weightKg: number | null, source: WorkoutEntry['source']) => void;
  removeWorkout: (id: string) => void;
}

const TrainingContext = createContext<TrainingValue | null>(null);

/** Dagens træning – gemt krypteret på telefonen, ny dag starter tom. */
export function TrainingProvider({ children }: { children: ReactNode }) {
  const [day, setDay] = useState<TrainingDay>({ date: todayKey(), entries: [] });
  const [loaded, setLoaded] = useState(false);
  const [chunkCount, setChunkCount] = useState(0);

  useEffect(() => {
    loadChunked(KEY)
      .then((raw) => {
        const stored = parseStoredTraining(raw, todayKey());
        if (stored) setDay(stored);
      })
      .catch(() => {
        // Kan loggen ikke læses, starter dagen bare tom.
      })
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    saveChunked(KEY, serializeTraining(day), chunkCount)
      .then(setChunkCount)
      .catch(() => {
        // Fejl ved gem må ikke vælte appen; næste ændring prøver igen.
      });
    // chunkCount med vilje udeladt: den ændres kun af selve gemningen.
  }, [loaded, day]);

  const value = useMemo<TrainingValue>(() => {
    const entries = day.date === todayKey() ? day.entries : [];
    return {
      entries,
      addWorkouts: (workouts, weightKg, source) =>
        setDay((prev) => {
          const now = todayKey();
          const base = prev.date === now ? prev.entries : [];
          return { date: now, entries: [...base, ...toWorkoutEntries(workouts, weightKg, source)] };
        }),
      removeWorkout: (id) => setDay((prev) => ({ ...prev, entries: prev.entries.filter((e) => e.id !== id) })),
    };
  }, [day]);

  return <TrainingContext.Provider value={value}>{children}</TrainingContext.Provider>;
}

export function useTraining(): TrainingValue {
  const value = useContext(TrainingContext);
  if (!value) throw new Error('useTraining skal bruges inde i TrainingProvider');
  return value;
}
