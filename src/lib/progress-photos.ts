/**
 * Fremskridtsbilleder gemt i appen – KUN på denne telefon (appens egen mappe, ikke billedbiblioteket).
 * Klienten: egne billeder ("mine"). Træneren: billeder fra en klient (gemt under klientens id).
 * Billederne er allerede gjort mindre og renset for GPS m.m., når de kommer hertil.
 */
import { Directory, File, Paths } from 'expo-file-system';

import { getValue, setValue } from './db';

export interface ProgressPhoto {
  id: string;
  date: string;
  /** Filnavn i mappen "progress". */
  file: string;
}

/** "mine" = mine egne billeder; ellers en klients id hos træneren. */
export type PhotoOwner = 'mine' | string;

const DIR_NAME = 'progress';
const keyFor = (owner: PhotoOwner) => (owner === 'mine' ? 'photos:mine' : `photos:client:${owner}`);

function dir(): Directory {
  const d = new Directory(Paths.document, DIR_NAME);
  if (!d.exists) d.create({ intermediates: true, idempotent: true });
  return d;
}

export function photoUri(p: ProgressPhoto): string {
  return new File(Paths.document, DIR_NAME, p.file).uri;
}

export function parsePhotos(raw: string | null): ProgressPhoto[] {
  if (!raw) return [];
  try {
    const list = JSON.parse(raw) as ProgressPhoto[];
    return Array.isArray(list)
      ? list.filter((p) => p && typeof p.id === 'string' && typeof p.file === 'string' && /^[\w.-]+$/.test(p.file) && typeof p.date === 'string')
      : [];
  } catch {
    return [];
  }
}

export async function loadPhotos(owner: PhotoOwner): Promise<ProgressPhoto[]> {
  return parsePhotos(await getValue(keyFor(owner)).catch(() => null));
}

/** Gemmer et billede (JPEG som base64) og returnerer det. Nyeste først. */
export async function savePhoto(owner: PhotoOwner, base64: string, date: string): Promise<ProgressPhoto> {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const file = `${owner === 'mine' ? 'mine' : 'c'}-${id}.jpg`;
  new File(dir(), file).write(base64, { encoding: 'base64' });
  const photo: ProgressPhoto = { id, date, file };
  const list = [photo, ...(await loadPhotos(owner))];
  await setValue(keyFor(owner), JSON.stringify(list));
  return photo;
}

export async function deletePhoto(owner: PhotoOwner, id: string): Promise<void> {
  const list = await loadPhotos(owner);
  const photo = list.find((p) => p.id === id);
  if (photo) {
    try {
      new File(Paths.document, DIR_NAME, photo.file).delete();
    } catch {
      // Filen kan allerede være væk.
    }
  }
  await setValue(keyFor(owner), JSON.stringify(list.filter((p) => p.id !== id)));
}

/** Sletter ALLE billeder i appen (bruges af "Slet alle mine data" og når en klient fjernes). */
export function deleteAllPhotoFiles(): void {
  try {
    const d = new Directory(Paths.document, DIR_NAME);
    if (d.exists) d.delete();
  } catch {
    // Intet at slette.
  }
}

export async function deleteClientPhotos(clientId: string): Promise<void> {
  for (const p of await loadPhotos(clientId)) await deletePhoto(clientId, p.id);
}
