/**
 * Dagens motivation på "I dag": en kort, venlig besked.
 * Den passer til dagen (træning i dag, dage i træk) og skifter ellers hver dag.
 * Aldrig skam eller tal om vægt – kun opmuntring.
 */
export type Motivation =
  | { kind: 'trained' }
  | { kind: 'streak'; days: number }
  | { kind: 'morning'; index: number }
  | { kind: 'general'; index: number };

export interface MotivationInput {
  hour: number;
  /** Dage i træk med træning. */
  streak: number;
  trainedToday: boolean;
  /** Dag i året (0–365), så beskeden skifter hver dag. */
  dayOfYear: number;
  morningCount: number;
  generalCount: number;
}

export function pickMotivation(i: MotivationInput): Motivation {
  if (i.trainedToday) return { kind: 'trained' };
  if (i.streak >= 2) return { kind: 'streak', days: i.streak };
  if (i.hour >= 4 && i.hour < 10 && i.morningCount > 0) return { kind: 'morning', index: i.dayOfYear % i.morningCount };
  return { kind: 'general', index: i.dayOfYear % Math.max(1, i.generalCount) };
}

export function dayOfYear(d: Date = new Date()): number {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86_400_000);
}
