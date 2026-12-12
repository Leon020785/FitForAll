/**
 * Påmindelser på telefonen (lokale notifikationer – ingen server).
 * Ren logik: ud fra brugerens valg og data regnes en liste af påmindelser,
 * som scheduler.ts lægger ind i telefonen. Kan testes uden telefon.
 */

export type Trigger =
  | { kind: 'daily'; hour: number; minute: number }
  /** weekday: 0 = mandag … 6 = søndag (samme som resten af appen). */
  | { kind: 'weekly'; weekday: number; hour: number; minute: number }
  | { kind: 'date'; date: Date };

export interface PlannedReminder {
  /** Fast id, så en påmindelse kan erstattes uden dubletter. */
  id: string;
  title: string;
  body: string;
  trigger: Trigger;
  /** Hvor appen åbner, når man trykker på påmindelsen. */
  url: string;
}

export interface CustomReminder {
  id: string;
  text: string;
  /** "HH:MM" */
  time: string;
  /** Ugedage 0–6 (mandag = 0). Tom = hver dag. */
  days: number[];
}

export interface ReminderSettings {
  vitamins: boolean;
  water: { on: boolean; times: string[] };
  training: { on: boolean; time: string };
  meals: { on: boolean; minutesBefore: number };
  custom: CustomReminder[];
}

export const DEFAULT_SETTINGS: ReminderSettings = {
  vitamins: false,
  water: { on: false, times: ['10:00', '14:00', '18:00'] },
  training: { on: false, time: '16:30' },
  meals: { on: false, minutesBefore: 0 },
  custom: [],
};

/** Standardtid for vitaminer uden eget klokkeslæt. */
export const SLOT_CLOCK = { morning: '08:00', midday: '12:00', evening: '20:00' } as const;

/** iOS tillader højst 64 ventende påmindelser pr. app. Vi holder god afstand. */
export const MAX_REMINDERS = 60;

export function parseHm(hm: string): { hour: number; minute: number } | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hm);
  return m ? { hour: Number(m[1]), minute: Number(m[2]) } : null;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** "HH:MM" minus et antal minutter (inden for samme døgn). */
export function minusMinutes(hm: string, min: number): string | null {
  const t = parseHm(hm);
  if (!t) return null;
  const total = Math.max(0, t.hour * 60 + t.minute - min);
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
}

export interface ReminderTexts {
  vitaminTitle: string;
  vitaminBody: (names: string) => string;
  waterTitle: string;
  waterToday: (glasses: number, goalGlasses: number) => string;
  waterGeneric: (goalGlasses: number) => string;
  trainingTitle: string;
  trainingBody: (session: string | null) => string;
  mealTitle: (slot: string) => string;
  mealBody: (dish: string) => string;
  customTitle: string;
}

export interface ReminderInput {
  settings: ReminderSettings;
  now: Date;
  vitamins: { name: string; time: keyof typeof SLOT_CLOCK; clock?: string }[];
  water: { glassesToday: number; goalGlasses: number };
  /** Ugedage med træning (0 = mandag). */
  trainingDays: number[];
  nextSession: string | null;
  meals: { slot: string; time?: string; dish: string }[];
  texts: ReminderTexts;
}

/** Regner alle påmindelser ud. Sorteret, og højst MAX_REMINDERS. */
export function planReminders(input: ReminderInput): PlannedReminder[] {
  const { settings: s, texts: t, now } = input;
  const out: PlannedReminder[] = [];

  // Vitaminer: én påmindelse pr. klokkeslæt med alle vitaminer på det tidspunkt.
  if (s.vitamins && input.vitamins.length > 0) {
    const byClock = new Map<string, string[]>();
    for (const v of input.vitamins) {
      const clock = v.clock && parseHm(v.clock) ? v.clock : SLOT_CLOCK[v.time];
      byClock.set(clock, [...(byClock.get(clock) ?? []), v.name]);
    }
    for (const [clock, names] of [...byClock.entries()].sort()) {
      const hm = parseHm(clock)!;
      out.push({
        id: `vitamin-${clock}`,
        title: t.vitaminTitle,
        body: t.vitaminBody(names.join(', ')),
        trigger: { kind: 'daily', ...hm },
        url: '/vitamins',
      });
    }
  }

  // Vand: i dag med det rigtige antal glas, fra i morgen en generel tekst.
  if (s.water.on) {
    const goal = input.water.goalGlasses;
    for (const clock of [...new Set(s.water.times)].sort()) {
      const hm = parseHm(clock);
      if (!hm) continue;
      const today = new Date(now);
      today.setHours(hm.hour, hm.minute, 0, 0);
      if (today > now && input.water.glassesToday < goal) {
        out.push({
          id: `water-today-${clock}`,
          title: t.waterTitle,
          body: t.waterToday(input.water.glassesToday, goal),
          trigger: { kind: 'date', date: today },
          url: '/',
        });
      }
      // Fra i morgen og frem (dagligt). I dag dækkes af påmindelsen ovenfor.
      for (let d = 1; d <= 6; d++) {
        const day = new Date(now);
        day.setDate(day.getDate() + d);
        day.setHours(hm.hour, hm.minute, 0, 0);
        out.push({ id: `water-${clock}-${d}`, title: t.waterTitle, body: t.waterGeneric(goal), trigger: { kind: 'date', date: day }, url: '/' });
      }
    }
  }

  // Træning: på de valgte træningsdage.
  if (s.training.on) {
    const hm = parseHm(s.training.time);
    if (hm) {
      for (const weekday of [...new Set(input.trainingDays)].sort()) {
        out.push({
          id: `training-${weekday}`,
          title: t.trainingTitle,
          body: t.trainingBody(input.nextSession),
          trigger: { kind: 'weekly', weekday, ...hm },
          url: '/training',
        });
      }
    }
  }

  // Måltider fra kostplanen (dem med et tidspunkt).
  if (s.meals.on) {
    for (const meal of input.meals) {
      const at = meal.time ? minusMinutes(meal.time, s.meals.minutesBefore) : null;
      const hm = at ? parseHm(at) : null;
      if (!hm) continue;
      out.push({
        id: `meal-${meal.slot}-${at}`,
        title: t.mealTitle(meal.slot),
        body: t.mealBody(meal.dish),
        trigger: { kind: 'daily', ...hm },
        url: '/plan',
      });
    }
  }

  // Egne påmindelser ("husk mig på det her kl. 17:30").
  for (const c of s.custom) {
    const hm = parseHm(c.time);
    if (!hm || !c.text.trim()) continue;
    const days = [...new Set(c.days)].filter((d) => d >= 0 && d <= 6).sort();
    if (days.length === 0 || days.length === 7) {
      out.push({ id: `custom-${c.id}`, title: t.customTitle, body: c.text, trigger: { kind: 'daily', ...hm }, url: '/' });
    } else {
      for (const weekday of days) {
        out.push({ id: `custom-${c.id}-${weekday}`, title: t.customTitle, body: c.text, trigger: { kind: 'weekly', weekday, ...hm }, url: '/' });
      }
    }
  }

  // Ved for mange: behold egne, vitaminer, træning og måltider – skær i vand-dagene længst ude.
  if (out.length <= MAX_REMINDERS) return out;
  const water = out.filter((r) => r.id.startsWith('water-') && !r.id.startsWith('water-today'));
  const rest = out.filter((r) => !water.includes(r));
  water.sort((a, b) => (a.trigger as { date: Date }).date.getTime() - (b.trigger as { date: Date }).date.getTime());
  return [...rest, ...water].slice(0, MAX_REMINDERS);
}

/** Vores ugedag (0 = mandag) → iOS/Expo (1 = søndag, 2 = mandag …). */
export const toExpoWeekday = (weekday: number) => ((weekday + 1) % 7) + 1;

export function parseSettings(raw: string | null): ReminderSettings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const o = JSON.parse(raw) as Partial<ReminderSettings>;
    const times = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string' && parseHm(v) !== null) : []);
    return {
      vitamins: o.vitamins === true,
      water: { on: o.water?.on === true, times: times(o.water?.times).length > 0 ? times(o.water?.times) : DEFAULT_SETTINGS.water.times },
      training: { on: o.training?.on === true, time: o.training && parseHm(o.training.time) ? o.training.time : DEFAULT_SETTINGS.training.time },
      meals: { on: o.meals?.on === true, minutesBefore: [0, 15, 30].includes(o.meals?.minutesBefore ?? -1) ? o.meals!.minutesBefore : 0 },
      custom: Array.isArray(o.custom)
        ? o.custom
            .filter((c): c is CustomReminder => !!c && typeof c.id === 'string' && typeof c.text === 'string' && parseHm(c.time) !== null)
            .map((c) => ({ id: c.id, text: c.text.slice(0, 120), time: c.time, days: Array.isArray(c.days) ? c.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6) : [] }))
            .slice(0, 10)
        : [],
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}
