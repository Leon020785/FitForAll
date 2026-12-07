/**
 * Navn og profilbillede – helt frivilligt. Gemmes kun på telefonen og sendes aldrig til AI'en eller andre.
 */
import type { IconName } from '@/components/ui/Icon';

export type AvatarId = 'run' | 'bike' | 'swim' | 'dumbbell' | 'stretch' | 'football' | 'bolt' | 'flame' | 'trophy' | 'heart';

/** Avatarer at vælge imellem: ikon + baggrund. */
export const AVATARS: readonly { id: AvatarId; icon: IconName; bg: string; fg: string }[] = [
  { id: 'run', icon: 'run', bg: '#ECE7F8', fg: '#5B3FA0' },
  { id: 'bike', icon: 'bike', bg: '#E3F2EE', fg: '#155C3B' },
  { id: 'swim', icon: 'swim', bg: '#E5EEF8', fg: '#1E4F8A' },
  { id: 'dumbbell', icon: 'dumbbell', bg: '#FBEBDD', fg: '#9A4A12' },
  { id: 'stretch', icon: 'stretch', bg: '#F8E8EC', fg: '#9A2F4B' },
  { id: 'football', icon: 'football', bg: '#E3F2EE', fg: '#155C3B' },
  { id: 'bolt', icon: 'bolt', bg: '#FFF4D6', fg: '#8A6100' },
  { id: 'flame', icon: 'flame', bg: '#FBEBDD', fg: '#9A4A12' },
  { id: 'trophy', icon: 'trophy', bg: '#FFF4D6', fg: '#8A6100' },
  { id: 'heart', icon: 'heart', bg: '#F8E8EC', fg: '#9A2F4B' },
];

export type Avatar = { kind: 'none' } | { kind: 'icon'; id: AvatarId } | { kind: 'photo'; file: string };

export interface Identity {
  name: string;
  avatar: Avatar;
}

export const EMPTY_IDENTITY: Identity = { name: '', avatar: { kind: 'none' } };
export const MAX_NAME = 30;

/** Fjerner mellemrum i enderne og begrænser længden. */
export function cleanName(text: string): string {
  return text.replace(/\s+/g, ' ').trimStart().slice(0, MAX_NAME);
}

export function parseIdentity(raw: string | null): Identity {
  if (!raw) return EMPTY_IDENTITY;
  try {
    const o = JSON.parse(raw) as { name?: unknown; avatar?: { kind?: unknown; id?: unknown; file?: unknown } };
    const name = typeof o.name === 'string' ? cleanName(o.name).trim() : '';
    const a = o.avatar;
    let avatar: Avatar = { kind: 'none' };
    if (a?.kind === 'icon' && AVATARS.some((x) => x.id === a.id)) avatar = { kind: 'icon', id: a.id as AvatarId };
    // Kun et rent filnavn i appens egen mappe – aldrig en sti udefra.
    if (a?.kind === 'photo' && typeof a.file === 'string' && /^avatar-[\w-]+\.jpg$/.test(a.file)) avatar = { kind: 'photo', file: a.file };
    return { name, avatar };
  } catch {
    return EMPTY_IDENTITY;
  }
}

/** Forbogstaver til en standard-avatar, fx "Leon Lorenzen" → "LL". */
export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  const first = parts[0][0] ?? '';
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : '';
  return (first + last).toUpperCase();
}
