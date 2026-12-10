/**
 * Opskrifter og ærligt råd til ét måltid i kostplanen.
 * Coachen giver 2 nemme opskrifter + en ærlig vurdering (hvor godt, bedste tidspunkt og hvorfor).
 * Brugeren kan bede om en ny opskrift ud fra sine egne ønsker.
 */
import { extractJson } from '../meal-plan/parse';
import type { MealOption, MealSlot } from '../meal-plan/types';
import { getReplyLanguage } from './language';

export const VERDICT_SCORES = ['great', 'good', 'ok', 'sometimes'] as const;
export type VerdictScore = (typeof VERDICT_SCORES)[number];
export const BEST_TIMES = ['morning', 'beforeTraining', 'afterTraining', 'midday', 'afternoon', 'evening'] as const;
export type BestTime = (typeof BEST_TIMES)[number];

export interface Recipe {
  title: string;
  minutes: number;
  ingredients: string[];
  steps: string[];
}

export interface MealVerdict {
  score: VerdictScore;
  text: string;
  bestTime: BestTime;
  why: string;
}

export interface MealAdvice {
  verdict: MealVerdict | null;
  recipes: Recipe[];
}

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const strList = (v: unknown, maxItems: number, maxLen: number): string[] =>
  Array.isArray(v) ? v.map((x) => str(x, maxLen)).filter(Boolean).slice(0, maxItems) : [];

function describe(option: MealOption, slot: MealSlot, time?: string): string {
  return (
    `Måltidet: "${option.name}" (${slot}${time ? `, kl. ${time}` : ''}). ` +
    `Ca. ${option.kcal} kcal, protein ${option.proteinG} g, kulhydrat ${option.carbsG} g, fedt ${option.fatG} g. ` +
    `Ingredienser: ${option.ingredients.join('; ')}.`
  );
}

const FORMAT = [
  'Svar KUN med JSON i dette format:',
  '{"verdict":{"score":"great|good|ok|sometimes","text":"ærlig vurdering i 1-2 sætninger","bestTime":"morning|beforeTraining|afterTraining|midday|afternoon|evening","why":"hvorfor det tidspunkt er godt, 1-2 sætninger"},',
  '"recipes":[{"title":"...","minutes":15,"ingredients":["120 g kylling", "..."],"steps":["...","..."]}]}',
];

/**
 * Beder om 2 nemme opskrifter (eller 1 efter brugerens ønske) + en ærlig vurdering.
 * goal/training: brugerens mål og om der trænes i dag, så rådet om tidspunkt passer.
 */
export function buildRecipeRequest(
  option: MealOption,
  slot: MealSlot,
  time: string | undefined,
  ctx: { goal: string | null; trainsToday: boolean; wish?: string },
): string {
  const wish = ctx.wish?.trim();
  return [
    describe(option, slot, time),
    ctx.goal ? `Brugerens træningsmål: ${ctx.goal}.` : '',
    ctx.trainsToday ? 'Brugeren træner i dag.' : '',
    wish
      ? `Lav 1 ny opskrift på måltidet efter brugerens ønske: "${wish.slice(0, 300)}". Hold dig tæt på samme kcal og makroer.`
      : 'Lav 2 nemme og hurtige opskrifter (højst 20-30 min, almindelige ingredienser fra et dansk supermarked) med samme kcal og makroer.',
    'Opskrifterne: ingredienser i gram/ml/stk og korte, nummererbare trin (højst 8). Ingen ingredienser, brugeren har fravalgt.',
    'Vurdering: vær ærlig og venlig – sig både, hvad der er godt, og hvad der kunne være bedre (fx for lidt protein eller grønt). Ingen skam og ingen ord som "forbudt" eller "usund".',
    'Bedste tidspunkt: vælg ét (fx efter træning pga. protein og kulhydrat til restitution, morgen pga. energi, aften pga. mæthed) og forklar kort hvorfor.',
    `Skriv alle tekster på ${getReplyLanguage()}.`,
    ...FORMAT,
  ]
    .filter(Boolean)
    .join('\n');
}

export function parseRecipeReply(text: string): MealAdvice | null {
  let o: Record<string, unknown>;
  try {
    o = extractJson(text) as Record<string, unknown>;
  } catch {
    return null;
  }
  const v = o.verdict as Record<string, unknown> | undefined;
  const verdict: MealVerdict | null =
    v && VERDICT_SCORES.includes(v.score as VerdictScore) && BEST_TIMES.includes(v.bestTime as BestTime) && str(v.text, 400)
      ? { score: v.score as VerdictScore, text: str(v.text, 400), bestTime: v.bestTime as BestTime, why: str(v.why, 400) }
      : null;
  const recipes: Recipe[] = Array.isArray(o.recipes)
    ? (o.recipes as unknown[])
        .map((r) => {
          const x = (r ?? {}) as Record<string, unknown>;
          const minutes = typeof x.minutes === 'number' && Number.isFinite(x.minutes) ? Math.round(Math.min(240, Math.max(1, x.minutes))) : 20;
          return { title: str(x.title, 80), minutes, ingredients: strList(x.ingredients, 20, 80), steps: strList(x.steps, 8, 300) };
        })
        .filter((r) => r.title && r.ingredients.length > 0 && r.steps.length > 0)
        .slice(0, 3)
    : [];
  if (!verdict && recipes.length === 0) return null;
  return { verdict, recipes };
}

/**
 * Læser et ufærdigt svar (streaming): vurderingen og de opskrifter, der allerede er skrevet færdig.
 * Lukker JSON'en efter det seneste færdige objekt og prøver at læse den. null = intet færdigt endnu.
 */
export function parsePartialRecipeReply(text: string): MealAdvice | null {
  const start = text.indexOf('{');
  if (start < 0) return null;
  const closers: string[] = [];
  const candidates: { end: number; close: string }[] = [];
  let inString = false;
  let escaped = false;
  for (let i = start; i < text.length; i++) {
    const c = text[i];
    if (inString) {
      if (escaped) escaped = false;
      else if (c === '\\') escaped = true;
      else if (c === '"') inString = false;
      continue;
    }
    if (c === '"') inString = true;
    else if (c === '{') closers.push('}');
    else if (c === '[') closers.push(']');
    else if (c === '}' || c === ']') {
      closers.pop();
      if (c === '}') candidates.push({ end: i + 1, close: [...closers].reverse().join('') });
      if (closers.length === 0) break;
    }
  }
  for (let k = candidates.length - 1; k >= 0 && k >= candidates.length - 4; k--) {
    const { end, close } = candidates[k];
    const parsed = parseRecipeReply(text.slice(start, end) + close);
    if (parsed) return parsed;
  }
  return null;
}

/** Nøgle til at gemme svaret, så det samme måltid ikke koster et nyt AI-kald. */
export function recipeCacheKey(option: MealOption): string {
  const base = `${option.name}|${option.kcal}|${option.proteinG}`;
  let h = 0;
  for (let i = 0; i < base.length; i++) h = (h * 31 + base.charCodeAt(i)) | 0;
  return `recipes:${(h >>> 0).toString(36)}`;
}

/** Søgelink til YouTube for en ret – aldrig et gættet videolink (samme princip som øvelser). */
export function recipeVideoUrl(title: string, queryWord: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title.trim()} ${queryWord}`)}`;
}
