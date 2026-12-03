import * as SecureStore from 'expo-secure-store';

import type { AiProvider } from './providers';

/**
 * Gemmer AI-forbindelsen krypteret på telefonen:
 * iOS Keychain / Android Keystore (NFK-01). Den sendes aldrig til vores server.
 */
const PROVIDER_KEY = 'ai_provider';
const API_KEY = 'ai_api_key';

export interface AiConnection {
  provider: AiProvider;
  apiKey: string;
}

export async function saveAiConnection({ provider, apiKey }: AiConnection): Promise<void> {
  await SecureStore.setItemAsync(PROVIDER_KEY, provider);
  await SecureStore.setItemAsync(API_KEY, apiKey);
}

export async function getAiConnection(): Promise<AiConnection | null> {
  const provider = await SecureStore.getItemAsync(PROVIDER_KEY);
  const apiKey = await SecureStore.getItemAsync(API_KEY);
  if ((provider !== 'openai' && provider !== 'anthropic') || !apiKey) return null;
  return { provider, apiKey };
}

export async function deleteAiConnection(): Promise<void> {
  await SecureStore.deleteItemAsync(PROVIDER_KEY);
  await SecureStore.deleteItemAsync(API_KEY);
}

/** Viser kun de sidste 4 tegn, fx "••••3f9a", så nøglen aldrig står fuldt på skærmen. */
export function maskApiKey(apiKey: string): string {
  return `••••${apiKey.slice(-4)}`;
}
