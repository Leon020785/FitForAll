/**
 * Mine vitaminer: en egen liste, som man krydser af hver dag.
 * Ikke til medicin. Listen bliver på telefonen; coachen ser den kun, hvis brugeren slår det til.
 */
export const SUPPLEMENT_TIMES = ['morning', 'midday', 'evening'] as const;
export type SupplementTime = (typeof SUPPLEMENT_TIMES)[number];
export type SupplementSource = 'me' | 'coach' | 'trainer';

export interface Supplement {
  id: string;
  name: string;
  /** Fri tekst, fx "1 tablet" eller "10 µg". */
  amount: string;
  time: SupplementTime;
  from: SupplementSource;
}

export const SUPPLEMENTS_KEY = 'supplements';
export const SUPPLEMENTS_AI_KEY = 'supplements_ai';
export const takenKey = (day: string) => `supplements_taken:${day}`;

const MAX_NAME = 60;
const MAX_AMOUNT = 40;

const isTime = (x: unknown): x is SupplementTime => (SUPPLEMENT_TIMES as readonly unknown[]).includes(x);
const isSource = (x: unknown): x is SupplementSource => x === 'me' || x === 'coach' || x === 'trainer';

export function cleanText(s: string, max: number): string {
  return s.replace(/\s+/g, ' ').trim().slice(0, max);
}

export function makeSupplement(
  input: { name: string; amount: string; time: SupplementTime; from?: SupplementSource },
  id: string,
): Supplement | null {
  const name = cleanText(input.name, MAX_NAME);
  if (!name) return null;
  return { id, name, amount: cleanText(input.amount, MAX_AMOUNT), time: input.time, from: input.from ?? 'me' };
}

export function parseSupplements(raw: string | null): Supplement[] {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    if (!Array.isArray(list)) return [];
    return list.flatMap((x) => {
      if (!x || typeof x !== 'object') return [];
      const o = x as Record<string, unknown>;
      if (typeof o.id !== 'string' || typeof o.name !== 'string' || !isTime(o.time)) return [];
      const s = makeSupplement(
        { name: o.name, amount: typeof o.amount === 'string' ? o.amount : '', time: o.time, from: isSource(o.from) ? o.from : 'me' },
        o.id,
      );
      return s ? [s] : [];
    });
  } catch {
    return [];
  }
}

export function parseTaken(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleTaken(taken: readonly string[], id: string): string[] {
  return taken.includes(id) ? taken.filter((x) => x !== id) : [...taken, id];
}

/** Sorteret efter tidspunkt på dagen. */
export function byTime(list: readonly Supplement[]): Record<SupplementTime, Supplement[]> {
  const out: Record<SupplementTime, Supplement[]> = { morning: [], midday: [], evening: [] };
  list.forEach((s) => out[s.time].push(s));
  return out;
}

/* ---------- Fra en træner (delekode) ---------- */

export interface SupplementInput {
  name: string;
  amount: string;
  time: SupplementTime;
}

const MAX_SHARED = 15;

/** Læser en liste fra en delekode. Ugyldige rækker springes over. */
export function parseSupplementInputs(data: unknown): SupplementInput[] {
  if (!Array.isArray(data)) return [];
  const out: SupplementInput[] = [];
  for (const x of data) {
    if (out.length >= MAX_SHARED) break;
    if (!x || typeof x !== 'object') continue;
    const o = x as Record<string, unknown>;
    if (typeof o.name !== 'string' || !isTime(o.time)) continue;
    const name = cleanText(o.name, MAX_NAME);
    if (!name) continue;
    out.push({ name, amount: typeof o.amount === 'string' ? cleanText(o.amount, MAX_AMOUNT) : '', time: o.time });
  }
  return out;
}

/** Kun dem, der ikke allerede står på listen (samme navn, uanset store/små bogstaver). */
export function newOnly(existing: readonly Supplement[], incoming: readonly SupplementInput[]): SupplementInput[] {
  const seen = new Set(existing.map((s) => s.name.toLowerCase()));
  return incoming.filter((s) => {
    const k = s.name.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}

/* ---------- Coachen ---------- */

const TAG = /\[\[supplement:([^|\]]+)\|([^|\]]*)\|(morning|midday|evening)\]\]/g;

/** Fjerner [[supplement:navn|mængde|tid]] fra svaret og giver forslagene tilbage. */
export function extractSupplementTags(text: string): {
  text: string;
  suggestions: { name: string; amount: string; time: SupplementTime }[];
} {
  const suggestions: { name: string; amount: string; time: SupplementTime }[] = [];
  const clean = text.replace(TAG, (_m, name: string, amount: string, time: SupplementTime) => {
    const n = cleanText(name, MAX_NAME);
    if (n && suggestions.length < 3) suggestions.push({ name: n, amount: cleanText(amount, MAX_AMOUNT), time });
    return '';
  });
  return { text: clean.replace(/[ \t]+\n/g, '\n').trim(), suggestions };
}

/** Regler til coachen (kun voksne). */
export const SUPPLEMENT_PROMPT = [
  'Kosttilskud: foreslå kun tilskud, når brugeren spørger, eller det tydeligt passer til samtalen. Følg officielle anbefalinger (fx Sundhedsstyrelsen, Nordic Nutrition Recommendations 2023) og nævn kilden. Maden kommer først.',
  'Foreslår du et tilskud, så skriv [[supplement:navn|mængde|morning/midday/evening]] på en linje for sig sidst i svaret (fx [[supplement:D-vitamin|10 µg|morning]]). Appen viser en "Tilføj"-knap; intet gemmes, før brugeren trykker.',
  'Aldrig medicin eller doser over de officielle anbefalinger. Ved sygdom, graviditet eller medicin: bed brugeren tale med lægen.',
  'Sportstilskud (kun voksne): kreatin 3–5 g om dagen, tidspunkt ligegyldigt (ISSN). Koffein/pre-workout: en kop kaffe 30–60 min før træning er nok; højst 200 mg koffein ad gangen og 400 mg om dagen for raske voksne, gravide højst 200 mg om dagen (EFSA); ikke sent på dagen pga. søvn. EAA (ca. 10 g) er kun nyttigt, hvis et måltid er proteinfattigt eller ved vægttab – ellers er nok protein fra maden det vigtigste (ISSN). Proteinpulver er mad, ikke nødvendigt.',
  'Kulhydrater før træning er godt: fx et let måltid 1–3 timer før, eller riskiks med honning/banan 30–60 min før. Ved hård træning over ca. 1 time hjælper lidt sukker undervejs (ISSN).',
  'Sig altid, hvornår på dagen tilskuddet bedst tages (fx D-vitamin til et måltid, jern ikke sammen med kaffe, te eller mælk).',
];

export function describeSupplements(list: readonly Supplement[], taken: readonly string[]): string {
  if (list.length === 0) return 'Brugerens vitaminliste er tom.';
  return [
    'Brugerens vitaminliste (taget i dag markeret med ✓):',
    ...list.map((s) => `- ${s.name}${s.amount ? ` (${s.amount})` : ''}, ${s.time}${taken.includes(s.id) ? ' ✓' : ''}`),
  ].join('\n');
}
