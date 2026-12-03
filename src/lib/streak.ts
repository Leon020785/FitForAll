import { addDays } from './training/calendar';

/**
 * Stime = antal dage i træk, hvor brugeren har logget mad eller træning.
 * I dag tæller med, hvis der er logget noget; ellers holder stimen fra i går stadig.
 */
export function computeStreak(activeDays: string[], today: string): number {
  const days = new Set(activeDays);
  let day = days.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day = addDays(day, -1);
  }
  return streak;
}

export interface Badge {
  id: 'firstWorkout' | 'tenWorkouts' | 'streak7' | 'record';
  earned: boolean;
}

/** Badges beregnes ud fra rigtige data – ingen falske præmier. */
export function computeBadges(input: { workoutCount: number; streak: number; hasRecord: boolean }): Badge[] {
  return [
    { id: 'firstWorkout', earned: input.workoutCount >= 1 },
    { id: 'record', earned: input.hasRecord },
    { id: 'streak7', earned: input.streak >= 7 },
    { id: 'tenWorkouts', earned: input.workoutCount >= 10 },
  ];
}
