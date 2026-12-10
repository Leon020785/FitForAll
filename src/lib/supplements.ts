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
  /** Præcist klokkeslæt "HH:MM" (valgfrit). Bruges også til påmindelser. */
  clock?: string;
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

/** "7:30", "07.30" eller "0730" → "07:30". Ugyldigt → null. */
export function parseClock(raw: string | null | undefined): string | null {
  const m = /^\s*([01]?\d|2[0-3])[:.]?([0-5]\d)\s*$/.exec(raw ?? '');
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : null;
}

/** Hvilken del af dagen et klokkeslæt hører til. */
export function slotForClock(clock: string): SupplementTime {
  const h = Number(clock.slice(0, 2));
  return h < 11 ? 'morning' : h < 16 ? 'midday' : 'evening';
}

export function makeSupplement(
  input: { name: string; amount: string; time: SupplementTime; clock?: string | null; from?: SupplementSource },
  id: string,
): Supplement | null {
  const name = cleanText(input.name, MAX_NAME);
  if (!name) return null;
  const clock = parseClock(input.clock);
  return {
    id,
    name,
    amount: cleanText(input.amount, MAX_AMOUNT),
    // Et klokkeslæt bestemmer selv, om det er morgen, middag eller aften.
    time: clock ? slotForClock(clock) : input.time,
    ...(clock ? { clock } : {}),
    from: input.from ?? 'me',
  };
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
        {
          name: o.name,
          amount: typeof o.amount === 'string' ? o.amount : '',
          time: o.time,
          clock: typeof o.clock === 'string' ? o.clock : null,
          from: isSource(o.from) ? o.from : 'me',
        },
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
  // Med klokkeslæt først i tidsorden, derefter dem uden.
  for (const k of SUPPLEMENT_TIMES) out[k].sort((a, b) => (a.clock ?? '99').localeCompare(b.clock ?? '99'));
  return out;
}

/* ---------- Fra en træner (delekode) ---------- */

export interface SupplementInput {
  name: string;
  amount: string;
  time: SupplementTime;
  clock?: string;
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
    const clock = typeof o.clock === 'string' ? parseClock(o.clock) : null;
    out.push({
      name,
      amount: typeof o.amount === 'string' ? cleanText(o.amount, MAX_AMOUNT) : '',
      time: clock ? slotForClock(clock) : o.time,
      ...(clock ? { clock } : {}),
    });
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

const TAG = /\[\[supplement:([^|\]]+)\|([^|\]]*)\|([^\]]+)\]\]/g;
const REMOVE_TAG = /\[\[supplement-remove:([^\]]+)\]\]/g;
const MAX_SUGGESTIONS = 6;

export interface SupplementSuggestion {
  name: string;
  amount: string;
  time: SupplementTime;
  clock?: string;
}

/**
 * Fjerner coachens koder fra svaret:
 * [[supplement:navn|mængde|tid]] (tid = morning/midday/evening eller "HH:MM") – tilføj eller opdatér,
 * [[supplement-remove:navn]] – fjern fra listen.
 */
export function extractSupplementTags(text: string): {
  text: string;
  suggestions: SupplementSuggestion[];
  removals: string[];
} {
  const suggestions: SupplementSuggestion[] = [];
  const removals: string[] = [];
  let clean = text.replace(TAG, (_m, name: string, amount: string, when: string) => {
    const n = cleanText(name, MAX_NAME);
    const w = when.trim();
    const clock = parseClock(w);
    const time: SupplementTime | null = clock ? slotForClock(clock) : isTime(w) ? w : null;
    if (n && time && suggestions.length < MAX_SUGGESTIONS) {
      suggestions.push({ name: n, amount: cleanText(amount, MAX_AMOUNT), time, ...(clock ? { clock } : {}) });
    }
    return '';
  });
  clean = clean.replace(REMOVE_TAG, (_m, name: string) => {
    const n = cleanText(name, MAX_NAME);
    if (n && removals.length < MAX_SUGGESTIONS) removals.push(n);
    return '';
  });
  return { text: clean.replace(/[ \t]+\n/g, '\n').trim(), suggestions, removals };
}

/** Finder et vitamin på listen ud fra navnet (store/små bogstaver er ligegyldige). */
export function findByName(list: readonly Supplement[], name: string): Supplement | undefined {
  const k = name.trim().toLowerCase();
  return list.find((s) => s.name.toLowerCase() === k);
}

/** Regler til coachen (kun voksne). */
export const SUPPLEMENT_PROMPT = [
  'Kosttilskud: foreslå kun tilskud, når brugeren spørger, eller det tydeligt passer til samtalen. Maden kommer først.',
  'Spørger brugeren, hvad en almindelig rask voksen bør tage: følg Sundhedsstyrelsens anbefalinger (i Sverige Livsmedelsverket) og Nordic Nutrition Recommendations 2023, og nævn kilden. D-vitamin 5–10 µg om dagen fra oktober til april anbefales til alle fra 4 år (hele året fx for personer over 70, dem der sjældent er udendørs, går tildækket eller har mørk hud). Fisk 350 g om ugen, heraf 200 g fed fisk – fisk er bedre end kapsler. Der er ingen officiel anbefaling af fiskeoliekapsler, heller ikke hvis man ikke spiser fisk (sundhed.dk, Lægehåndbogen); sig det ærligt, og hjælp kun, hvis brugeren selv ønsker det. Veganere: B12-vitamin. Kvinder, der planlægger graviditet: folsyre 400 µg.',
  'Vær ærlig om tilskud uden generel anbefaling for raske (fx zink, magnesium, multivitamin): sig at der ikke er en officiel anbefaling, og at maden normalt dækker behovet. Ønsker brugeren dem alligevel, må du gerne hjælpe med fornuftig mængde (aldrig over EFSAs øvre grænse) og tidspunkt (fx magnesium om aftenen, zink til et måltid, fedtopløselige vitaminer som D og fiskeolie til et måltid med fedt).',
  'Foreslår du tilskud, så skriv for hvert ét [[supplement:navn|mængde|tid]] på en linje for sig sidst i svaret. Tid er et klokkeslæt som 08:00 (helst) eller morning/midday/evening. Fx [[supplement:D-vitamin|10 µg|08:00]]. Appen viser knapper "Tilføj" og "Tilføj alle"; intet gemmes, før brugeren trykker. Står vitaminet allerede på brugerens liste, bliver knappen til "Opdatér" (samme kode med ny mængde eller tid).',
  'Vil brugeren have et vitamin fjernet fra listen, så skriv [[supplement-remove:navn]] (præcis navnet fra listen). Appen viser en knap, så brugeren selv bekræfter.',
  'Spørg gerne, hvornår brugeren spiser og går i seng, så tiderne passer til deres dag.',
  'Aldrig medicin eller doser over de officielle anbefalinger. Ved sygdom, graviditet eller medicin: bed brugeren tale med lægen.',
  'Sportstilskud (kun voksne): kreatin 3–5 g om dagen, tidspunkt ligegyldigt (ISSN). Koffein/pre-workout: en kop kaffe 30–60 min før træning er nok; højst 200 mg koffein ad gangen og 400 mg om dagen for raske voksne, gravide højst 200 mg om dagen (EFSA); ikke sent på dagen pga. søvn. EAA (ca. 10 g) er kun nyttigt, hvis et måltid er proteinfattigt eller ved vægttab – ellers er nok protein fra maden det vigtigste (ISSN). Proteinpulver er mad, ikke nødvendigt.',
  'Kulhydrater før træning er godt: fx et let måltid 1–3 timer før, eller riskiks med honning/banan 30–60 min før. Ved hård træning over ca. 1 time hjælper lidt sukker undervejs (ISSN).',
  'Sig altid, hvornår på dagen tilskuddet bedst tages (fx D-vitamin til et måltid, jern ikke sammen med kaffe, te eller mælk).',
];

export function describeSupplements(list: readonly Supplement[], taken: readonly string[]): string {
  if (list.length === 0) return 'Brugerens vitaminliste er tom.';
  return [
    'Brugerens vitaminliste (taget i dag markeret med ✓):',
    ...list.map((s) => `- ${s.name}${s.amount ? ` (${s.amount})` : ''}, ${s.clock ?? s.time}${taken.includes(s.id) ? ' ✓' : ''}`),
  ].join('\n');
}
