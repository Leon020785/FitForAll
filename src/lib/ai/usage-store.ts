import { getValue, setValue } from '../db';
import { setUsageListener } from './chat';
import { addUsage, monthKey, parseMonth, type MonthUsage } from './usage';

type Listener = () => void;
const listeners = new Set<Listener>();
let queue: Promise<void> = Promise.resolve();

/** Gemmer hvert AI-svars forbrug for den aktuelle måned på telefonen. Kaldes én gang ved opstart. */
export function startUsageTracking(): void {
  setUsageListener((_provider, model, usage) => {
    // I kø, så to svar lige efter hinanden ikke overskriver hinanden.
    queue = queue
      .then(async () => {
        const key = monthKey();
        await setValue(key, JSON.stringify(addUsage(parseMonth(await getValue(key)), model, usage)));
        listeners.forEach((l) => l());
      })
      .catch(() => undefined);
  });
}

export async function loadMonthUsage(date: Date = new Date()): Promise<MonthUsage> {
  return parseMonth(await getValue(monthKey(date)).catch(() => null));
}

/** Giver besked, når forbruget ændrer sig (fx så Profil opdaterer tallet). */
export function subscribeUsage(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
