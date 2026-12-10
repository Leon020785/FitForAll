/**
 * Træneren skriver selv en plan – frit, linje for linje – og appen laver en rigtig plan ud af det.
 * Ren logik, kan testes. Planerne valideres med de samme regler som planer fra AI'en.
 */
import { MEAL_SLOTS, type MealPlan, type MealSlot } from '../meal-plan/types';
import { parsePlan, type TrainingPlan } from '../training/plan';

/* ---------- Kostplan ---------- */

export interface MealDraft {
  /** Navnet klienten ser, fx "Morgenmad" eller "Måltid 2". */
  title: string;
  /** Sat, når navnet er et af appens faste måltider (giver rigtigt ikon og rækkefølge). */
  slot?: MealSlot;
  time: string;
  /** Én ting pr. linje. */
  text: string;
  kcal: string;
  protein: string;
}

export const MAX_MEALS = 8;

const num = (s: string): number | null => {
  const n = Number(s.replace(',', '.').trim());
  return s.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null;
};
const lines = (text: string) =>
  text
    .split('\n')
    .map((l) => l.replace(/^[-•*]\s*/, '').trim())
    .filter(Boolean)
    .slice(0, 20);
const isHm = (s: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(s.trim());

/**
 * Bygger kostplanen. Kcal fordeles på måltider uden tal; protein, kulhydrat og fedt anslås
 * efter de nordiske anbefalinger (protein 20 %, kulhydrat 50 %, fedt 30 %), hvor træneren ikke har skrevet dem.
 * Giver null, hvis der mangler noget.
 */
export function buildMealPlan(dayKcal: string, drafts: MealDraft[]): { plan: MealPlan } | { error: 'needFood' | 'needKcal' } {
  const meals = drafts.filter((d) => lines(d.text).length > 0).slice(0, MAX_MEALS);
  if (meals.length === 0) return { error: 'needFood' };
  const day = num(dayKcal);
  const given = meals.map((m) => num(m.kcal));
  const known = given.reduce<number>((s, k) => s + (k ?? 0), 0);
  const missing = given.filter((k) => k === null).length;
  if (missing > 0 && (day === null || day - known <= 0)) return { error: 'needKcal' };
  const share = missing > 0 && day !== null ? (day - known) / missing : 0;

  let lastSlot: MealSlot = 'breakfast';
  const out = meals.map((m, i) => {
    const kcal = Math.max(1, Math.round(given[i] ?? share));
    const protein = num(m.protein);
    const proteinG = Math.round(protein ?? (kcal * 0.2) / 4);
    const restKcal = Math.max(0, kcal - proteinG * 4);
    // Måltider uden fast navn får samme plads som måltidet før, så rækkefølgen bevares.
    const slot = m.slot ?? (i === 0 ? 'breakfast' : lastSlot);
    lastSlot = slot;
    const items = lines(m.text);
    return {
      slot,
      ...(isHm(m.time) ? { time: m.time.trim() } : {}),
      ...(m.title.trim() ? { title: m.title.trim().slice(0, 30) } : {}),
      options: [
        {
          name: items[0].slice(0, 80),
          kcal,
          proteinG,
          carbsG: Math.round((restKcal * (0.5 / 0.8)) / 4),
          fatG: Math.round((restKcal * (0.3 / 0.8)) / 9),
          ingredients: items,
          tags: [],
        },
      ],
    };
  });
  // Stabil sortering efter appens måltidsrækkefølge (lige pladser beholder trænerens rækkefølge).
  out.sort((a, b) => MEAL_SLOTS.indexOf(a.slot) - MEAL_SLOTS.indexOf(b.slot));
  const targetKcal = day ?? out.reduce((s, m) => s + m.options[0].kcal, 0);
  return { plan: { targetKcal: Math.round(targetKcal), meals: out } };
}

/** En gemt kostplan tilbage til felter, så den kan rettes. */
export function mealDrafts(plan: MealPlan, slotName: (slot: MealSlot) => string): { dayKcal: string; meals: MealDraft[] } {
  return {
    dayKcal: String(plan.targetKcal),
    meals: plan.meals.slice(0, MAX_MEALS).map((m) => {
      const o = m.options[0];
      return {
        title: m.title ?? slotName(m.slot),
        ...(m.title ? {} : { slot: m.slot }),
        time: m.time ?? '',
        text: (o?.ingredients.length ? o.ingredients : [o?.name ?? '']).join('\n'),
        kcal: o ? String(o.kcal) : '',
        protein: o ? String(o.proteinG) : '',
      };
    }),
  };
}

/* ---------- Træningsplan ---------- */

export interface DayDraft {
  name: string;
  focus: string;
  /** Én øvelse pr. linje, fx "Squat 3x8", "Planke 3x30 sek" eller "Løb 20 min". */
  text: string;
}

export const MAX_DAYS = 7;

/** "Squat 3x8" → navn, sæt og gentagelser. Uden tal: 3 × 10. "Løb 20 min" → 1 × 20 min. */
export function parseExerciseLine(line: string): { name: string; sets: number; reps: string; minutes?: number } | null {
  const l = line.replace(/^[-•*]\s*/, '').trim();
  if (!l) return null;
  const sr = /^(.*?)[\s:,-]+(\d{1,2})\s*[x×*]\s*(\d{1,3}(?:\s*[-–]\s*\d{1,3})?)\s*(sek|sec|s|min)?\.?$/i.exec(l);
  if (sr && sr[1].trim()) {
    const unit = sr[4]?.toLowerCase();
    const reps = sr[3].replace(/\s/g, '').replace('-', '–');
    if (unit === 'min') return { name: sr[1].trim(), sets: Number(sr[2]), reps: `${reps} min`, minutes: Number(reps.split('–')[0]) };
    return { name: sr[1].trim(), sets: Number(sr[2]), reps: unit ? `${reps} sek` : reps };
  }
  const time = /^(.*?)[\s:,-]+(\d{1,3})\s*min\.?$/i.exec(l);
  if (time && time[1].trim()) return { name: time[1].trim(), sets: 1, reps: `${time[2]} min`, minutes: Number(time[2]) };
  return { name: l, sets: 3, reps: '10' };
}

export function buildTrainingPlan(name: string, drafts: DayDraft[], now: Date = new Date()): TrainingPlan | null {
  const days = drafts
    .slice(0, MAX_DAYS)
    .map((d, i) => ({
      id: `day${i + 1}`,
      name: d.name.trim() || `${i + 1}`,
      focus: d.focus.trim(),
      exercises: d.text
        .split('\n')
        .map(parseExerciseLine)
        .filter((e): e is NonNullable<typeof e> => e !== null)
        .slice(0, 15)
        .map((e) => ({ ...e, restSec: e.minutes ? 0 : 90 })),
    }))
    .filter((d) => d.exercises.length > 0);
  if (days.length === 0) return null;
  return parsePlan({ name: name.trim(), level: 'intermediate', goal: 'fitness', daysPerWeek: days.length, equipment: 'gym', days, notes: '' }, now);
}

/** En gemt træningsplan tilbage til felter. */
export function dayDrafts(plan: TrainingPlan): DayDraft[] {
  return plan.days.map((d) => ({
    name: d.name,
    focus: d.focus,
    text: d.exercises.map((e) => `${e.name} ${e.sets}x${e.reps.replace(' sek', ' sek').replace('–', '-')}`).join('\n'),
  }));
}

/** Planen som tekst – sendes til AI'en, når træneren vil have hjælp til at gøre den færdig. */
export function mealDraftText(dayKcal: string, meals: MealDraft[]): string {
  return [
    dayKcal.trim() ? `Kcal pr. dag: ${dayKcal.trim()}` : '',
    ...meals
      .filter((m) => m.text.trim())
      .map((m, i) =>
        [`${m.title.trim() || `Måltid ${i + 1}`}${m.time.trim() ? ` (${m.time.trim()})` : ''}${m.kcal.trim() ? ` – ${m.kcal.trim()} kcal` : ''}:`, ...lines(m.text).map((l) => `- ${l}`)].join('\n'),
      ),
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function dayDraftText(name: string, days: DayDraft[]): string {
  return [
    name.trim() ? `Plan: ${name.trim()}` : '',
    ...days.filter((d) => d.text.trim()).map((d) => [`${d.name.trim()}${d.focus.trim() ? ` (${d.focus.trim()})` : ''}:`, ...lines(d.text).map((l) => `- ${l}`)].join('\n')),
  ]
    .filter(Boolean)
    .join('\n\n');
}
