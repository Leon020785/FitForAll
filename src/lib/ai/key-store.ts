import * as SecureStore from 'expo-secure-store';

import { aiBlockedForAge } from '../age';
import type { AiProvider } from './providers';

/**
 * Gemmer AI-forbindelsen krypteret på telefonen:
 * iOS Keychain / Android Keystore (NFK-01). Den sendes aldrig til vores server.
 */
const PROVIDER_KEY = 'ai_provider';
const API_KEY = 'ai_api_key';
/**
 * Brugerens udtrykkelige samtykke til at sende data til AI-udbyderen (Apple-regel 5.1.2(i)).
 * Gemmes som "<udbyder>:<version>". Ændrer vi, hvad der sendes, hæves versionen, så brugeren spørges igen.
 */
export const CONSENT_KEY = 'ai_consent';
export const CONSENT_VERSION = 1;

export interface AiConnection {
  provider: AiProvider;
  apiKey: string;
}

export async function saveAiConnection({ provider, apiKey }: AiConnection): Promise<void> {
  await SecureStore.setItemAsync(PROVIDER_KEY, provider);
  await SecureStore.setItemAsync(API_KEY, apiKey);
}

/** Den gemte nøgle – også uden samtykke. Kun til "Forbind din AI"-siden. */
export async function getStoredAiConnection(): Promise<AiConnection | null> {
  const provider = await SecureStore.getItemAsync(PROVIDER_KEY);
  const apiKey = await SecureStore.getItemAsync(API_KEY);
  if ((provider !== 'openai' && provider !== 'anthropic') || !apiKey) return null;
  return { provider, apiKey };
}

/** Profilens alder – sat af appen, når profilen ændres. Børn under 15 får ingen AI (se lib/age.ts). */
let profileAge: number | null = null;
export function setAiAgeGate(age: number | null): void {
  profileAge = age;
}

export function consentValue(provider: AiProvider): string {
  return `${provider}:${CONSENT_VERSION}`;
}

export async function hasAiConsent(provider: AiProvider): Promise<boolean> {
  return (await SecureStore.getItemAsync(CONSENT_KEY)) === consentValue(provider);
}

export async function saveAiConsent(provider: AiProvider): Promise<void> {
  await SecureStore.setItemAsync(CONSENT_KEY, consentValue(provider));
}

/**
 * Forbindelsen, som resten af appen bruger. Uden samtykke til netop denne udbyder er AI'en
 * IKKE forbundet – så kan intet sendes, før brugeren har sagt ja.
 */
export async function getAiConnection(): Promise<AiConnection | null> {
  if (aiBlockedForAge(profileAge)) return null;
  const stored = await getStoredAiConnection();
  if (!stored || !(await hasAiConsent(stored.provider))) return null;
  return stored;
}

/** Fjerner nøglen og samtykket (= trækker samtykket tilbage). */
export async function deleteAiConnection(): Promise<void> {
  await SecureStore.deleteItemAsync(PROVIDER_KEY);
  await SecureStore.deleteItemAsync(API_KEY);
  await SecureStore.deleteItemAsync(CONSENT_KEY);
}

/** Viser kun de sidste 4 tegn, fx "••••3f9a", så nøglen aldrig står fuldt på skærmen. */
export function maskApiKey(apiKey: string): string {
  return `••••${apiKey.slice(-4)}`;
}
