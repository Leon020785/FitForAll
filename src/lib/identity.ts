/**
 * Navn og profilbillede – helt frivilligt. Gemmes kun på telefonen og sendes aldrig til AI'en eller andre.
 */
import type { IconName } from '@/components/ui/Icon';
import { colors } from '@/constants/theme';

export type AvatarId = 'run' | 'bike' | 'swim' | 'dumbbell' | 'stretch' | 'football' | 'bolt' | 'flame' | 'trophy' | 'heart';

/** Avatarer at vælge imellem: ikon + baggrund. */
export const AVATARS: readonly { id: AvatarId; icon: IconName; bg: string; fg: string }[] = [
  { id: 'run', icon: 'run', bg: colors.lavender, fg: colors.fgViolet },
  { id: 'bike', icon: 'bike', bg: colors.mint, fg: colors.fgGreen },
  { id: 'swim', icon: 'swim', bg: colors.sky, fg: colors.fgBlue },
  { id: 'dumbbell', icon: 'dumbbell', bg: colors.peach, fg: colors.fgOrange },
  { id: 'stretch', icon: 'stretch', bg: colors.rose, fg: colors.fgRose },
  { id: 'football', icon: 'football', bg: colors.mint, fg: colors.fgGreen },
  { id: 'bolt', icon: 'bolt', bg: colors.cream, fg: colors.fgGold },
  { id: 'flame', icon: 'flame', bg: colors.peach, fg: colors.fgOrange },
  { id: 'trophy', icon: 'trophy', bg: colors.cream, fg: colors.fgGold },
  { id: 'heart', icon: 'heart', bg: colors.rose, fg: colors.fgRose },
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
