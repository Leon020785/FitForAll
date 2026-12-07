/**
 * Madlog ("Spist i dag"): det, brugeren faktisk har spist – uden at have en kostplan.
 * Kun dagens log gemmes; en ny dag starter tom.
 */

/** Én ting, brugeren har spist. Tal fra AI'en er skøn. */
export interface FoodItem {
  name: string;
  /** Fx "60 g havregryn + 200 ml mælk". Kan være tom ved manuel indtastning. */
  amount: string;
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export interface FoodEntry extends FoodItem {
  id: string;
  /** Klokkeslæt "HH:MM", hvor den blev logget. */
  time: string;
  /** 'ai' = anslået af coachen, 'manual' = brugeren skrev selv, 'plan' = afkrydset fra kostplanen. */
  source: 'ai' | 'manual' | 'plan';
  /** Dagsdel valgt af brugeren eller kostplanen. Mangler den, regnes den ud fra klokkeslættet. */
  part?: DayPart;
}

export interface DayLog {
  /** "YYYY-MM-DD" i telefonens tidszone. */
  date: string;
  entries: FoodEntry[];
}

export interface Totals {
  kcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
}

const MAX_ITEMS = 30;
const MAX_KCAL = 5000;
const MAX_MACRO = 500;

const pad = (n: number) => String(n).padStart(2, '0');

/** Dagens dato som "YYYY-MM-DD" (lokal tid, ikke UTC). */
export function todayKey(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function timeOfDay(now: Date = new Date()): string {
  return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

export function sumEntries(items: FoodItem[]): Totals {
  const total = items.reduce(
    (acc, e) => ({
      kcal: acc.kcal + e.kcal,
      proteinG: acc.proteinG + e.proteinG,
      carbsG: acc.carbsG + e.carbsG,
      fatG: acc.fatG + e.fatG,
    }),
    { kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 },
  );
  return {
    kcal: Math.round(total.kcal),
    proteinG: Math.round(total.proteinG),
    carbsG: Math.round(total.carbsG),
    fatG: Math.round(total.fatG),
  };
}

const clampNumber = (v: unknown, max: number): number | null =>
  typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= max ? Math.round(v) : null;

/**
 * Læser og validerer en liste af madvarer fra AI'en.
 * Ugyldige linjer springes over; en tom liste giver null.
 */
export function parseFoodItems(raw: unknown): FoodItem[] | null {
  if (!Array.isArray(raw)) return null;
  const items: FoodItem[] = [];
  for (const r of raw.slice(0, MAX_ITEMS)) {
    if (typeof r !== 'object' || r === null) continue;
    const o = r as Record<string, unknown>;
    const name = typeof o.name === 'string' ? o.name.trim().slice(0, 60) : '';
    const kcal = clampNumber(o.kcal, MAX_KCAL);
    if (name === '' || kcal === null) continue;
    items.push({
      name,
      amount: typeof o.amount === 'string' ? o.amount.trim().slice(0, 80) : '',
      kcal,
      proteinG: clampNumber(o.proteinG, MAX_MACRO) ?? 0,
      carbsG: clampNumber(o.carbsG, MAX_MACRO) ?? 0,
      fatG: clampNumber(o.fatG, MAX_MACRO) ?? 0,
    });
  }
  return items.length > 0 ? items : null;
}

/** Gør madvarer til log-linjer med id og klokkeslæt. */
export function toEntries(items: FoodItem[], source: FoodEntry['source'], now: Date = new Date(), part?: DayPart): FoodEntry[] {
  const time = timeOfDay(now);
  // Tilfældig endelse: to registreringer i samme millisekund må ikke få samme id (kostplanen kobler på id).
  const tag = Math.random().toString(36).slice(2, 7);
  return items.map((item, i) => ({ ...item, id: `${now.getTime()}-${i}-${tag}`, time, source, ...(part ? { part } : {}) }));
}

export interface ManualInput {
  name: string;
  kcal: string;
  protein: string;
  carbs: string;
  fat: string;
}

export type ManualResult = { ok: true; item: FoodItem } | { ok: false; error: 'name' | 'kcal' | 'macro' };

/** Tal som "12,5" eller "12.5". Tom tekst giver 0 (makroer er valgfrie). */
function parseOptional(text: string, max: number): number | null {
  const t = text.trim().replace(',', '.');
  if (t === '') return 0;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n) : null;
}

/** Validerer "Tilføj selv"-formularen, så appen også virker helt uden AI. */
export function validateManualEntry(input: ManualInput): ManualResult {
  const name = input.name.trim();
  if (name === '') return { ok: false, error: 'name' };
  const kcalText = input.kcal.trim().replace(',', '.');
  const kcal = Number(kcalText);
  if (kcalText === '' || !Number.isFinite(kcal) || kcal < 0 || kcal > MAX_KCAL) return { ok: false, error: 'kcal' };
  const proteinG = parseOptional(input.protein, MAX_MACRO);
  const carbsG = parseOptional(input.carbs, MAX_MACRO);
  const fatG = parseOptional(input.fat, MAX_MACRO);
  if (proteinG === null || carbsG === null || fatG === null) return { ok: false, error: 'macro' };
  return { ok: true, item: { name: name.slice(0, 60), amount: '', kcal: Math.round(kcal), proteinG, carbsG, fatG } };
}

/* ---------- Gem på telefonen ---------- */

type Row = (string | number)[];

/** Kompakt format, fordi krypteret lager (SecureStore) har små pladser. */
export function serializeLog(log: DayLog): string {
  const rows: Row[] = log.entries.map((e) => [
    e.id,
    e.name,
    e.amount,
    e.kcal,
    e.proteinG,
    e.carbsG,
    e.fatG,
    e.time,
    e.source === 'ai' ? 'a' : e.source === 'plan' ? 'p' : 'm',
    // Valgfri 10. kolonne: dagsdel. Gamle logs uden den kan stadig læses.
    ...(e.part ? [e.part] : []),
  ]);
  return JSON.stringify({ v: 1, d: log.date, e: rows });
}

/** Læser gemt log. Ugyldige data giver null; en log fra en anden dag giver en tom log for i dag. */
export function parseStoredLog(raw: string | null, today: string): DayLog | null {
  if (!raw) return null;
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null) return null;
  const d = data as { v?: unknown; d?: unknown; e?: unknown };
  if (d.v !== 1 || typeof d.d !== 'string' || !Array.isArray(d.e)) return null;
  if (d.d !== today) return { date: today, entries: [] };

  const entries: FoodEntry[] = [];
  for (const r of d.e) {
    if (!Array.isArray(r) || (r.length !== 9 && r.length !== 10)) continue;
    const [id, name, amount, kcal, p, c, f, time, src, part] = r as unknown[];
    if (typeof id !== 'string' || typeof name !== 'string' || typeof amount !== 'string') continue;
    if (typeof time !== 'string' || (src !== 'a' && src !== 'm' && src !== 'p')) continue;
    const nums = [kcal, p, c, f].map((n) => clampNumber(n, MAX_KCAL));
    if (nums.some((n) => n === null)) continue;
    const [k, pp, cc, ff] = nums as number[];
    entries.push({ id, name, amount, kcal: k, proteinG: pp, carbsG: cc, fatG: ff, time, source: src === 'a' ? 'ai' : src === 'p' ? 'plan' : 'manual', ...(isDayPart(part) ? { part } : {}) });
  }
  return { date: today, entries };
}

/** SecureStore anbefaler små værdier, så lange tekster deles op i stykker. */
export const CHUNK_SIZE = 1000;

export function splitIntoChunks(text: string, size: number = CHUNK_SIZE): string[] {
  if (text === '') return [''];
  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += size) chunks.push(text.slice(i, i + size));
  return chunks;
}

export const DAY_PARTS = ['morning', 'midday', 'afternoon', 'evening'] as const;
export type DayPart = (typeof DAY_PARTS)[number];

export function isDayPart(v: unknown): v is DayPart {
  return typeof v === 'string' && (DAY_PARTS as readonly string[]).includes(v);
}

/**
 * Hvilken del af dagen et klokkeslæt "HH:MM" hører til. Kl. 00–04 er sen aften, ikke morgen.
 * offsetHours forskyder dagen for brugere, der fx arbejder om natten (første måltid kl. 16 → offset 9).
 */
export function dayPart(time: string, offsetHours = 0): DayPart {
  const h = (((Number(time.slice(0, 2)) - offsetHours) % 24) + 24) % 24;
  if (h < 4) return 'evening';
  if (h < 10) return 'morning';
  if (h < 14) return 'midday';
  if (h < 17) return 'afternoon';
  return 'evening';
}

/** Linjens dagsdel: brugerens/kostplanens valg, ellers klokkeslættet. */
export function entryPart(e: FoodEntry, offsetHours = 0): DayPart {
  return e.part ?? dayPart(e.time, offsetHours);
}

/**
 * Dagsdel for et måltid fra kostplanen. Morgenmad, frokost og aftensmad er entydige;
 * de andre følger planens vejledende tid, hvis den findes.
 */
export function slotPart(slot: string, planTime?: string, offsetHours = 0): DayPart {
  if (slot === 'breakfast') return 'morning';
  if (slot === 'lunch') return 'midday';
  if (slot === 'dinner') return 'evening';
  if (planTime && /^\d{2}:\d{2}$/.test(planTime)) return dayPart(planTime, offsetHours);
  return 'afternoon';
}

/** Grupperer dagens linjer efter tid på dagen, i rækkefølge. Tomme grupper udelades. */
export function groupByDayPart(entries: FoodEntry[], offsetHours = 0): { part: DayPart; entries: FoodEntry[] }[] {
  return DAY_PARTS.map((part) => ({ part, entries: entries.filter((e) => entryPart(e, offsetHours) === part) }))
    .filter((g) => g.entries.length > 0);
}
