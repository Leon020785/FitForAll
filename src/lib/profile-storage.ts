import { DIET_TYPES, type DietPreferences, type DietType } from './diet';
import { ACTIVITY_FACTORS, type ActivityLevel } from './energy';
import { parseEatingTimes, type EatingTimes } from './eating-times';
import type { ProfileFormValues } from './profile-validation';
import { parseSports, type Sport } from './sports';

/** Det, der gemmes på telefonen. version gør det muligt at ændre formatet senere. */
export interface StoredProfile {
  version: 1;
  values: ProfileFormValues;
  activity: ActivityLevel;
  diet: DietPreferences;
  detailLevel: 'simple' | 'medium' | 'detailed';
  /** Tilføjet senere – mangler i ældre gemte profiler (så bliver listen tom). */
  sports: Sport[];
  /** Tilføjet senere. Mangler = ikke valgt endnu. */
  eatingTimes?: EatingTimes;
}

export function serializeProfile(profile: Omit<StoredProfile, 'version'>): string {
  return JSON.stringify({ version: 1, ...profile } satisfies StoredProfile);
}

const isString = (v: unknown): v is string => typeof v === 'string';

/**
 * Læser gemte data sikkert. Alt, der er ugyldigt eller fra et ukendt format,
 * giver null, så appen bare starter med en tom profil i stedet for at gå ned.
 */
export function parseStoredProfile(raw: string | null): StoredProfile | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  if (d.version !== 1) return null;

  const v = d.values as Record<string, unknown> | undefined;
  if (!v || !isString(v.age) || !isString(v.height) || !isString(v.weight)) return null;
  const sex = v.sex === 'male' || v.sex === 'female' ? v.sex : null;

  const activity = d.activity as ActivityLevel;
  if (!(activity in ACTIVITY_FACTORS)) return null;

  const diet = d.diet as Record<string, unknown> | undefined;
  if (!diet || !DIET_TYPES.includes(diet.diet as DietType) || !Array.isArray(diet.excludedFoods)) {
    return null;
  }

  const detailLevel = d.detailLevel;
  if (detailLevel !== 'simple' && detailLevel !== 'medium' && detailLevel !== 'detailed') return null;

  return {
    version: 1,
    values: { sex, age: v.age, height: v.height, weight: v.weight },
    activity,
    diet: { diet: diet.diet as DietType, excludedFoods: diet.excludedFoods.filter(isString) },
    detailLevel,
    sports: parseSports(d.sports),
    ...(parseEatingTimes(d.eatingTimes) ? { eatingTimes: parseEatingTimes(d.eatingTimes) } : {}),
  };
}
