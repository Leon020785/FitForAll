import type { BodyInput, Sex } from './energy';

/** Det, brugeren har tastet – altid tekst, fordi det kommer fra tekstfelter. */
export interface ProfileFormValues {
  sex: Sex | null;
  age: string;
  height: string;
  weight: string;
}

export type ProfileField = keyof ProfileFormValues;
export type ProfileErrorCode = 'required' | 'notNumber' | 'outOfRange';

export type ValidationResult =
  | { ok: true; body: BodyInput }
  | { ok: false; errors: Partial<Record<ProfileField, ProfileErrorCode>> };

/** Tilladte intervaller. Appen er for alle fra 6 år – børn og unge får særlige regler (se lib/age.ts). */
export const PROFILE_LIMITS = {
  age: { min: 6, max: 100 },
  height: { min: 100, max: 250 },
  weight: { min: 15, max: 300 },
} as const;

/** Læser et tal, og tillader dansk decimalkomma ("70,5"). */
export function parseNumber(text: string): number | null {
  const cleaned = text.trim().replace(',', '.');
  if (cleaned === '') return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

function checkNumber(
  text: string,
  limits: { min: number; max: number },
): { value: number } | { error: ProfileErrorCode } {
  if (text.trim() === '') return { error: 'required' };
  const value = parseNumber(text);
  if (value === null) return { error: 'notNumber' };
  if (value < limits.min || value > limits.max) return { error: 'outOfRange' };
  return { value };
}

/** Validerer formularen og giver enten en færdig BodyInput eller fejl pr. felt. */
export function validateProfile(values: ProfileFormValues): ValidationResult {
  const errors: Partial<Record<ProfileField, ProfileErrorCode>> = {};

  if (values.sex === null) errors.sex = 'required';
  const age = checkNumber(values.age, PROFILE_LIMITS.age);
  const height = checkNumber(values.height, PROFILE_LIMITS.height);
  const weight = checkNumber(values.weight, PROFILE_LIMITS.weight);

  if ('error' in age) errors.age = age.error;
  if ('error' in height) errors.height = height.error;
  if ('error' in weight) errors.weight = weight.error;

  if (values.sex === null || 'error' in age || 'error' in height || 'error' in weight) {
    return { ok: false, errors };
  }
  return {
    ok: true,
    body: { sex: values.sex, ageYears: age.value, heightCm: height.value, weightKg: weight.value },
  };
}
