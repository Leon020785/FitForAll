/**
 * Brugerens spisetider: hvornår dagens første og sidste måltid er.
 * 'auto' = "Ved ikke – giv mig et forslag". undefined (ikke gemt) = ikke valgt endnu.
 * Ren logik uden telefon-afhængigheder.
 */
export type EatingTimes = { mode: 'set'; first: string; last: string } | { mode: 'auto' };

const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const isTime = (v: unknown): v is string => typeof v === 'string' && TIME_RE.test(v);

export function toMinutes(time: string): number {
  return Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
}

export function fromMinutes(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Flyt et klokkeslæt, fx +30 min. 23:30 + 30 = 00:00. */
export function shiftTime(time: string, deltaMin: number): string {
  return fromMinutes(toMinutes(time) + deltaMin);
}

export const DEFAULT_EATING: { first: string; last: string } = { first: '07:00', last: '20:00' };

export function parseEatingTimes(raw: unknown): EatingTimes | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const o = raw as Record<string, unknown>;
  if (o.mode === 'auto') return { mode: 'auto' };
  if (o.mode === 'set' && isTime(o.first) && isTime(o.last)) return { mode: 'set', first: o.first, last: o.last };
  return undefined;
}

/** Minutter fra første til sidste måltid. Går over midnat ved natarbejde (fx 16:00 → 04:00 = 12 t). */
export function windowMinutes(first: string, last: string): number {
  const diff = toMinutes(last) - toMinutes(first);
  return diff > 0 ? diff : diff + 1440;
}

/**
 * Starter brugerens dag ikke om morgenen (første måltid før 04 eller fra 11)?
 * Så hedder måltiderne "1. måltid, 2. måltid …" i stedet for morgenmad osv.
 */
export function isShiftedDay(t: EatingTimes | undefined): boolean {
  if (!t || t.mode !== 'set') return false;
  const h = Number(t.first.slice(0, 2));
  return h < 4 || h >= 11;
}

/**
 * Hvor mange timer brugerens dag er forskudt i forhold til en normal dag (første måltid kl. 07).
 * Bruges til at sortere "Spist i dag" efter brugerens egen dag.
 */
export function dayOffsetHours(t: EatingTimes | undefined): number {
  if (!isShiftedDay(t) || !t || t.mode !== 'set') return 0;
  return Math.round(toMinutes(t.first) / 60) - 7;
}

/** Tekst til AI'en (kostplan og coach). Skrevet på dansk som resten af instruktionerne. */
export function describeEatingTimes(t: EatingTimes | undefined): string {
  if (!t) {
    return 'Brugerens spisetider er ikke valgt. Handler det om måltider, så spørg kort, hvornår brugeren bedst kan lide at spise (første og sidste måltid), eller tilbyd at foreslå tider. De kan også vælges i Profil.';
  }
  if (t.mode === 'auto') {
    return 'Brugeren kender ikke sine bedste spisetider og vil have et forslag. Vælg tider, der passer til målet og træningen, og forklar kort hvorfor.';
  }
  const hours = Math.round(windowMinutes(t.first, t.last) / 6) / 10;
  const night = toMinutes(t.last) <= toMinutes(t.first) ? ' Dagen går over midnat (fx natarbejde) – det er helt i orden.' : '';
  return `Brugeren spiser første måltid kl. ${t.first} og sidste måltid kl. ${t.last} (ca. ${hours} timer).${night} Læg ALLE måltider inden for dette tidsrum, i rækkefølge, og sæt "time" til et klokkeslæt i tidsrummet. Spørg ikke om spisetider igen.`;
}

/** Læser "kl. 13" / "13:30" / "13.30" fra en tekst – bruges, når AI'en foreslår at gemme nye tider. */
export function normalizeTime(text: string): string | null {
  const m = /(\d{1,2})(?:[:.](\d{2}))?/.exec(text);
  if (!m) return null;
  const h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (h > 23 || min > 59) return null;
  return fromMinutes(h * 60 + min);
}

/**
 * Skal måltidet hedde "1. måltid" i stedet for "Morgenmad"? Kun på en forskudt dag,
 * og ikke for før/efter træning, hvor navnet siger noget vigtigt.
 */
export function numberedName(slot: string, t: EatingTimes | undefined): boolean {
  return isShiftedDay(t) && slot !== 'preWorkout' && slot !== 'postWorkout';
}
