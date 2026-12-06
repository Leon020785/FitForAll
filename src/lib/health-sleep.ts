import { Platform } from 'react-native';

import { asleepMinutes, sleepWindow } from './sleep';

/**
 * Søvn fra Apple Sundhed (fx målt af Apple Watch). Kun iPhone.
 * Tallet bliver på telefonen og sendes aldrig til AI'en (Apples regler for HealthKit-data).
 */
const SLEEP = 'HKCategoryTypeIdentifierSleepAnalysis' as const;

export const healthSleepSupported = Platform.OS === 'ios';

type HealthKit = typeof import('@kingstinct/react-native-healthkit');

function healthKit(): HealthKit | null {
  if (!healthSleepSupported) return null;
  try {
    // Hentes først her, så Android og web aldrig indlæser modulet.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('@kingstinct/react-native-healthkit') as HealthKit;
  } catch {
    return null;
  }
}

export type HealthSleepResult = { ok: true; minutes: number } | { ok: false; reason: 'unavailable' | 'none' };

/**
 * Spørger om lov (første gang) og henter nattens søvn.
 * Apple fortæller ikke appen, om brugeren sagde nej – så "ingen søvn" kan også betyde "ingen adgang".
 */
export async function readSleepFromHealth(now: Date = new Date()): Promise<HealthSleepResult> {
  const hk = healthKit();
  if (!hk || !hk.isHealthDataAvailable()) return { ok: false, reason: 'unavailable' };
  try {
    await hk.requestAuthorization({ toRead: [SLEEP] });
    const { start, end } = sleepWindow(now);
    const samples = await hk.queryCategorySamples(SLEEP, {
      limit: 0,
      filter: { date: { startDate: start, endDate: end } },
    });
    const minutes = asleepMinutes(
      samples.map((s) => ({ start: s.startDate.getTime(), end: s.endDate.getTime(), value: Number(s.value) })),
    );
    return minutes > 0 ? { ok: true, minutes } : { ok: false, reason: 'none' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}
