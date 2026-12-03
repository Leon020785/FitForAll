import * as SecureStore from 'expo-secure-store';

/** Velkomstskærmene vises kun første gang. Husket på telefonen. */
const KEY = 'onboarding_v1';

export function hasSeenOnboarding(): boolean {
  try {
    return SecureStore.getItem(KEY) === 'done';
  } catch {
    // Kan det ikke læses, viser vi ikke velkomsten igen og igen.
    return true;
  }
}

export function markOnboardingSeen(): void {
  try {
    SecureStore.setItem(KEY, 'done');
  } catch {
    // Ikke kritisk: værst tænkeligt ses velkomsten én gang mere.
  }
}
