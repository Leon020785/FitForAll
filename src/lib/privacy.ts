import { Directory, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';

import { deleteDatabase } from './db';
import { deleteAllPhotoFiles } from './progress-photos';
import { clearChunked } from './secure-chunks';

/** Har brugeren læst "Sikkerhed og privatliv" første gang? Husket på telefonen. */
const SEEN_KEY = 'privacy_v1';

export function hasSeenPrivacy(): boolean {
  try {
    return SecureStore.getItem(SEEN_KEY) === 'done';
  } catch {
    return true;
  }
}

export function markPrivacySeen(): void {
  try {
    SecureStore.setItem(SEEN_KEY, 'done');
  } catch {
    // Ikke kritisk: værst tænkeligt vises siden én gang mere.
  }
}

/** Alle enkelt-nøgler appen gemmer i telefonens krypterede lager. */
const SECURE_KEYS = ['ai_provider', 'ai_api_key', 'ai_consent', 'profile_v1', 'onboarding_v1', 'language_v1', SEEN_KEY, 'training_plan', 'active_workout', 'whats_new_v1', 'identity_v1'];
/** Lange værdier gemt i flere stykker (se secure-chunks). */
const CHUNKED_KEYS = ['foodlog_v1', 'training_v1'];

type Listener = () => void;
const listeners = new Set<Listener>();

/** Roden af appen lytter, så alle skærme starter forfra (tomme) efter sletning. */
export function subscribeDataReset(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * "Slet alle mine data": fjerner AI-nøgle, profil, madlog, træning, planer og
 * indstillinger fra telefonen. Vi har ingen server, så der er intet andet sted at slette.
 * Det, der allerede er sendt til OpenAI/Anthropic, styres af deres egne regler.
 */
export async function deleteAllData(): Promise<void> {
  // Fremskridtsbilleder ligger som filer i appens mappe – de slettes også.
  deleteAllPhotoFiles();
  // Profilbilledet ligger også som fil i appens mappe.
  try {
    const d = new Directory(Paths.document, 'profile');
    if (d.exists) d.delete();
  } catch {
    // Intet at slette.
  }
  const results = await Promise.allSettled([
    ...SECURE_KEYS.map((k) => SecureStore.deleteItemAsync(k)),
    ...CHUNKED_KEYS.map((k) => clearChunked(k)),
    deleteDatabase(),
  ]);
  listeners.forEach((l) => l());
  if (results.some((r) => r.status === 'rejected')) throw new Error('delete-incomplete');
}
