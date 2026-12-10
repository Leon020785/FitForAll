import { reloadAppAsync } from 'expo';
import * as SecureStore from 'expo-secure-store';
import * as Updates from 'expo-updates';

const REOPEN_KEY = 'reopen_tab_v1';

/**
 * Genstarter appen med samme version (fx efter skift af tema).
 * reloadAppAsync virker i både test- og App Store-builds. Updates.reloadAsync er reserve.
 * `reopen` = den fane, appen skal åbne på igen (fx 'profile'), så brugeren lander samme sted.
 * Giver false, hvis ingen af dem virkede – så må brugeren selv lukke og åbne appen.
 */
export async function restartApp(reopen?: 'profile'): Promise<boolean> {
  try {
    if (reopen) SecureStore.setItem(REOPEN_KEY, reopen);
  } catch {
    // Ikke kritisk: så starter appen bare på I dag.
  }
  try {
    await reloadAppAsync('Tema skiftet');
    return true;
  } catch {
    try {
      await Updates.reloadAsync();
      return true;
    } catch {
      return false;
    }
  }
}

let taken = false;

/** Fanen appen skal åbne på efter en genstart (kun første gang efter start). */
export function takeReopenTab(): 'profile' | null {
  if (taken) return null;
  taken = true;
  try {
    const v = SecureStore.getItem(REOPEN_KEY);
    if (v) SecureStore.deleteItemAsync(REOPEN_KEY).catch(() => undefined);
    return v === 'profile' ? 'profile' : null;
  } catch {
    return null;
  }
}
