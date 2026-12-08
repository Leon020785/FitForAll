import { Platform } from 'react-native';

import type { WorkoutActivityProps } from '@/widgets/WorkoutActivity';

import { doneSets, type ActiveWorkout } from './active';

/**
 * Styrkepasset på låseskærmen (Live Activity, kun iPhone). Alle kald fejler stille,
 * fx i Expo Go eller hvis brugeren har slået Live Activities fra.
 */
export interface WorkoutLiveLabels {
  setsLabel: string;
  restLabel: string;
  next: (exercise: string) => string;
}

/** Næste øvelse = den første med et sæt, der ikke er klaret. */
export function nextExercise(active: ActiveWorkout): string | null {
  return active.exercises.find((e) => e.sets.some((s) => !s.done))?.name ?? null;
}

/** Bygger det, låseskærmen viser. Ingen pause: restEnd = restStart. */
export function workoutLiveProps(
  active: ActiveWorkout,
  rest: { startMs: number; endMs: number } | null,
  labels: WorkoutLiveLabels,
): WorkoutActivityProps {
  const { done, total } = doneSets(active);
  const next = nextExercise(active);
  return {
    title: active.dayName,
    startMs: active.startedAt,
    sets: `${done}/${total}`,
    setsLabel: labels.setsLabel,
    next: next ? labels.next(next) : '',
    restStartMs: rest?.startMs ?? 0,
    restEndMs: rest && rest.endMs > rest.startMs ? rest.endMs : (rest?.startMs ?? 0),
    restLabel: labels.restLabel,
  };
}

type Instance = {
  update: (p: WorkoutActivityProps) => Promise<void>;
  end: (policy?: 'default' | 'immediate', p?: WorkoutActivityProps) => Promise<void>;
};
type Factory = { start: (p: WorkoutActivityProps, url?: string) => Instance; getInstances: () => Instance[] };

function factory(): Factory | null {
  if (Platform.OS !== 'ios') return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return (require('@/widgets/WorkoutActivity') as { default: Factory }).default;
  } catch {
    return null;
  }
}

let current: Instance | null = null;

/** Starter (eller genbruger efter en genstart) og opdaterer låseskærmen. */
export function showWorkoutActivity(props: WorkoutActivityProps): void {
  if (current) {
    current.update(props).catch(() => undefined);
    return;
  }
  const f = factory();
  if (!f) return;
  try {
    current = f.getInstances()[0] ?? f.start(props, 'fitforall://workout');
    current.update(props).catch(() => undefined);
  } catch {
    current = null;
  }
}

export function endWorkoutActivity(): void {
  const f = factory();
  const all = current ? [current] : (f?.getInstances() ?? []);
  current = null;
  all.forEach((a) => a.end('immediate').catch(() => undefined));
}
