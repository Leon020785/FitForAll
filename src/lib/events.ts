/**
 * Egne aftaler i kalenderen, fx "15. dec kl. 10: cykeltur med Ali" eller en træningstid fra træneren.
 * Ren logik uden telefon-afhængigheder. Aftalerne bliver på telefonen.
 */
export type EventSource = 'me' | 'coach' | 'trainer';

export interface CalendarEvent {
  id: string;
  /** "YYYY-MM-DD" */
  date: string;
  /** "HH:MM" (valgfrit – uden tid = hele dagen). */
  time?: string;
  title: string;
  from: EventSource;
}

export interface EventInput {
  date: string;
  time?: string;
  title: string;
}

export const EVENTS_KEY = 'calendar_events_v1';
const MAX_TITLE = 80;
const MAX_EVENTS = 300;
const MAX_SHARED = 30;

export function isDate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function isTime(s: unknown): s is string {
  return typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}

const clean = (s: string) => s.replace(/\s+/g, ' ').trim().slice(0, MAX_TITLE);

export function makeEvent(input: EventInput & { from?: EventSource }, id: string): CalendarEvent | null {
  const title = clean(input.title ?? '');
  if (!title || !isDate(input.date)) return null;
  return { id, date: input.date, ...(isTime(input.time) ? { time: input.time } : {}), title, from: input.from ?? 'me' };
}

export function parseEvents(raw: string | null): CalendarEvent[] {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list
      .flatMap((x) => {
        if (!x || typeof x !== 'object') return [];
        const o = x as Record<string, unknown>;
        if (typeof o.id !== 'string' || typeof o.title !== 'string' || typeof o.date !== 'string') return [];
        const from: EventSource = o.from === 'coach' || o.from === 'trainer' ? o.from : 'me';
        const e = makeEvent({ date: o.date, time: typeof o.time === 'string' ? o.time : undefined, title: o.title, from }, o.id);
        return e ? [e] : [];
      })
      .slice(-MAX_EVENTS);
  } catch {
    return [];
  }
}

/** Sorteret efter dato og tid (heldagsaftaler først på dagen). */
export function sortEvents(list: readonly CalendarEvent[]): CalendarEvent[] {
  return [...list].sort((a, b) => (a.date + (a.time ?? '00:00')).localeCompare(b.date + (b.time ?? '00:00')));
}

export function eventsOn(list: readonly CalendarEvent[], date: string): CalendarEvent[] {
  return sortEvents(list.filter((e) => e.date === date));
}

/** De næste aftaler fra og med i dag. */
export function upcoming(list: readonly CalendarEvent[], today: string, n = 3): CalendarEvent[] {
  return sortEvents(list.filter((e) => e.date >= today)).slice(0, n);
}

/** Samme aftale (dato, tid og titel) findes allerede? */
export function isDuplicate(list: readonly CalendarEvent[], e: EventInput): boolean {
  const t = clean(e.title).toLowerCase();
  return list.some((x) => x.date === e.date && (x.time ?? '') === (isTime(e.time) ? e.time : '') && x.title.toLowerCase() === t);
}

/* ---------- Fra en træner (delekode) ---------- */

export function parseEventInputs(data: unknown): EventInput[] {
  if (!Array.isArray(data)) return [];
  const out: EventInput[] = [];
  for (const x of data) {
    if (out.length >= MAX_SHARED) break;
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    const e = makeEvent({ date: String(o.date ?? ''), time: typeof o.time === 'string' ? o.time : undefined, title: String(o.title ?? '') }, 'x');
    if (e) out.push({ date: e.date, ...(e.time ? { time: e.time } : {}), title: e.title });
  }
  return out;
}

/* ---------- Coachen ---------- */

const TAG = /\[\[event:(\d{4}-\d{2}-\d{2})\|([^|\]]*)\|([^\]]+)\]\]/g;

/** Fjerner [[event:YYYY-MM-DD|HH:MM|titel]] fra svaret og giver forslagene tilbage (højst 5). */
export function extractEventTags(text: string): { text: string; events: EventInput[] } {
  const events: EventInput[] = [];
  const out = text.replace(TAG, (_m, date: string, time: string, title: string) => {
    const e = makeEvent({ date, time: time.trim(), title }, 'x');
    if (e && events.length < 5) events.push({ date: e.date, ...(e.time ? { time: e.time } : {}), title: e.title });
    return '';
  });
  return { text: out.replace(/[ \t]+\n/g, '\n').trim(), events };
}

/** Regler til coachen. `today` = "YYYY-MM-DD", `weekday` = dagens navn, så "på lørdag" kan regnes ud. */
export function eventPrompt(today: string, weekday: string): string {
  return [
    `Kalender: i dag er ${today} (${weekday}).`,
    'Vil brugeren have noget i kalenderen (fx "15. december skal jeg cykle med Ali kl. 10" eller "træning med min træner på torsdag kl. 17"), så skriv [[event:YYYY-MM-DD|HH:MM|kort titel]] på en linje for sig sidst i svaret. Uden klokkeslæt: [[event:YYYY-MM-DD||titel]].',
    'Regn datoen ud fra i dag (næste gang ugedagen kommer, hvis brugeren siger en ugedag). Er dato eller tid uklar, så spørg først. Appen viser en knap "Tilføj til kalender"; intet gemmes, før brugeren trykker.',
  ].join(' ');
}
