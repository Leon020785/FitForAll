import type { TrainingPlan } from '../training/plan';

/**
 * En plan, træneren lige har lavet til en klient med AI'en (ikke sin egen plan).
 * Holdes kun i hukommelsen, indtil den er delt.
 */
let pending: { training: TrainingPlan; clientName: string } | null = null;

export function setPendingClientPlan(p: typeof pending): void {
  pending = p;
}

export function getPendingClientPlan(): typeof pending {
  return pending;
}
