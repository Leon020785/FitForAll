import { useProfile } from '@/context/ProfileContext';
import { tr } from '@/i18n';
import { numberedName } from '@/lib/eating-times';
import type { MealSlot } from '@/lib/meal-plan/types';

/**
 * Navnet på et måltid i kostplanen. Starter brugerens dag ikke om morgenen
 * (fx natarbejde), hedder det "1. måltid" i stedet for "Morgenmad".
 */
export function useMealName(): (slot: MealSlot, index: number, title?: string) => string {
  const { eatingTimes } = useProfile();
  // Et navn, træneren selv har skrevet, vinder.
  return (slot, index, title) => title || (numberedName(slot, eatingTimes) ? tr.eatingTimes.mealNumber(index + 1) : tr.plan.slots[slot]);
}
