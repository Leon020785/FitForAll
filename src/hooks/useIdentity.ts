import { Directory, File, Paths } from 'expo-file-system';
import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';

import { subscribeDataReset } from '@/lib/privacy';
import { cleanName, EMPTY_IDENTITY, parseIdentity, type AvatarId, type Identity } from '@/lib/identity';

/** Navn og profilbillede – frivilligt, kun på telefonen. */
export const IDENTITY_KEY = 'identity_v1';
const DIR_NAME = 'profile';

function read(): Identity {
  try {
    return parseIdentity(SecureStore.getItem(IDENTITY_KEY));
  } catch {
    return EMPTY_IDENTITY;
  }
}

let state: Identity = read();
const listeners = new Set<(s: Identity) => void>();

function publish(next: Identity) {
  state = next;
  try {
    SecureStore.setItem(IDENTITY_KEY, JSON.stringify(next));
  } catch {
    // Ikke kritisk: navnet og billedet er pynt.
  }
  listeners.forEach((l) => l(state));
}

function dir(): Directory {
  const d = new Directory(Paths.document, DIR_NAME);
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
}

function deleteFile(file: string) {
  try {
    new File(Paths.document, DIR_NAME, file).delete();
  } catch {
    // Filen kan allerede være væk.
  }
}

export function avatarUri(file: string): string {
  return new File(Paths.document, DIR_NAME, file).uri;
}

export function setName(text: string): void {
  publish({ ...state, name: cleanName(text) });
}

export function setAvatarIcon(id: AvatarId): void {
  if (state.avatar.kind === 'photo') deleteFile(state.avatar.file);
  publish({ ...state, avatar: { kind: 'icon', id } });
}

/** Gemmer et profilbillede (JPEG som base64, allerede gjort lille og renset for GPS m.m.). */
export function setAvatarPhoto(base64: string): void {
  // Nyt filnavn hver gang, så det gamle billede ikke bliver vist fra cachen.
  const file = `avatar-${Date.now().toString(36)}.jpg`;
  new File(dir(), file).write(base64, { encoding: 'base64' });
  if (state.avatar.kind === 'photo') deleteFile(state.avatar.file);
  publish({ ...state, avatar: { kind: 'photo', file } });
}

export function removeAvatar(): void {
  if (state.avatar.kind === 'photo') deleteFile(state.avatar.file);
  publish({ ...state, avatar: { kind: 'none' } });
}

// "Slet alle mine data" fjerner nøglen og billedet (lib/privacy.ts) – her glemmes det også i hukommelsen.
subscribeDataReset(() => {
  state = EMPTY_IDENTITY;
  listeners.forEach((l) => l(state));
});

export function useIdentity(): Identity {
  const [value, setValue] = useState(state);
  useEffect(() => {
    listeners.add(setValue);
    setValue(state);
    return () => {
      listeners.delete(setValue);
    };
  }, []);
  return value;
}
