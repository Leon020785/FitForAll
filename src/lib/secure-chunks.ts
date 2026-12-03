import * as SecureStore from 'expo-secure-store';

import { splitIntoChunks } from './food-log/food-log';

/**
 * Krypteret lager (SecureStore) anbefaler små værdier, så lange tekster
 * (fx dagens madlog eller træning) gemmes i flere stykker under samme navn.
 */
export async function loadChunked(key: string): Promise<string | null> {
  const count = Number(await SecureStore.getItemAsync(`${key}_n`));
  if (!Number.isInteger(count) || count < 1) return null;
  const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${key}_${i}`)));
  return parts.every((p) => p !== null) ? parts.join('') : null;
}

/** Gemmer og returnerer antal stykker, så overskydende gamle stykker kan ryddes næste gang. */
export async function saveChunked(key: string, text: string, previousCount: number): Promise<number> {
  const chunks = splitIntoChunks(text);
  await Promise.all(chunks.map((c, i) => SecureStore.setItemAsync(`${key}_${i}`, c)));
  await SecureStore.setItemAsync(`${key}_n`, String(chunks.length));
  for (let i = chunks.length; i < previousCount; i++) await SecureStore.deleteItemAsync(`${key}_${i}`);
  return chunks.length;
}

/** Sletter alle stykker (bruges når data er flyttet et andet sted hen). */
export async function clearChunked(key: string): Promise<void> {
  const count = Number(await SecureStore.getItemAsync(`${key}_n`));
  if (Number.isInteger(count)) for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${key}_${i}`);
  await SecureStore.deleteItemAsync(`${key}_n`);
}
