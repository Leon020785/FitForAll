import { reloadAppAsync } from 'expo';
import * as Updates from 'expo-updates';

/**
 * Genstarter appen med samme version (fx efter skift af tema).
 * reloadAppAsync virker i både test- og App Store-builds. Updates.reloadAsync er reserve.
 * Giver false, hvis ingen af dem virkede – så må brugeren selv lukke og åbne appen.
 */
export async function restartApp(): Promise<boolean> {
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
