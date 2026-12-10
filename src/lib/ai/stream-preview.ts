/**
 * Hvad brugeren ser, mens AI'en skriver (streaming).
 * - Almindelig chat: teksten indtil nu, uden appens skjulte mærker ([[...]]).
 * - JSON-svar (kost- og træningsplaner): hvilke måltider/dage der er skrevet indtil nu.
 */
import { MEAL_SLOTS, type MealSlot } from '../meal-plan/types';

/** Fjerner færdige [[...]]-mærker og et halvt mærke i slutningen. */
export function visibleStreamText(text: string): string {
  const withoutTags = text.replace(/\[\[[^\]]*\]\]/g, '');
  const open = withoutTags.lastIndexOf('[[');
  const visible = open >= 0 ? withoutTags.slice(0, open) : withoutTags;
  // Et enkelt "[" til sidst kan være starten på et mærke.
  return visible.replace(/\[$/, '').trimEnd();
}

/** Måltider, som AI'en er nået til i en kostplan (i rækkefølge, uden gentagelser). */
export function mealSlotsSoFar(text: string): MealSlot[] {
  const found: MealSlot[] = [];
  for (const m of text.matchAll(/"slot"\s*:\s*"([a-zA-Z]+)"/g)) {
    const slot = m[1] as MealSlot;
    if ((MEAL_SLOTS as readonly string[]).includes(slot) && !found.includes(slot)) found.push(slot);
  }
  return found;
}

/** Antal træningsdage, AI'en er nået til i en træningsplan. */
export function trainingDaysSoFar(text: string): number {
  return [...text.matchAll(/"exercises"\s*:\s*\[/g)].length;
}
