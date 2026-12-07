/**
 * Coachen kan rette og tilføje alle steder i appen fra den almindelige chat.
 * Den skriver korte koder; appen viser en knap pr. handling, og intet ændres uden brugerens tryk.
 *
 *   [[food:navn|mængde|kcal|protein|kulhydrat|fedt]]  → tilføj til "Spist i dag"
 *   [[workout:navn|type|minutter|MET]]                → tilføj træning i dag
 *   [[workout-delete:id]]                             → slet en træning (fx dobbelt registreret)
 *   [[water:ml]]                                      → tilføj vand i dag
 *   [[sleep:minutter]]                                → gem nattens søvn
 *   [[plan-edit:ønske]]                               → åbn kostplan-chatten med ønsket udfyldt
 */
import { parseFoodItems, type FoodItem } from '../food-log/food-log';
import { parseWorkouts, type Workout } from '../training/training';

export interface ChatActions {
  foods: FoodItem[];
  workouts: Workout[];
  deletes: string[];
  waterMl: number | null;
  sleepMin: number | null;
  planEdit: string | null;
}

const NUM = '(\\d{1,4}(?:[.,]\\d{1,2})?)';
const FOOD = new RegExp(`\\[\\[food:([^|\\]]{1,60})\\|([^|\\]]{0,80})\\|${NUM}\\|${NUM}\\|${NUM}\\|${NUM}\\]\\]`, 'g');
const WORKOUT = new RegExp(`\\[\\[workout:([^|\\]]{1,60})\\|(cardio|strength|sport|other)\\|${NUM}\\|${NUM}\\]\\]`, 'g');
const DELETE = /\[\[workout-delete:([A-Za-z0-9_-]{1,64})\]\]/g;
const WATER = /\[\[water:(\d{1,4})\]\]/g;
const SLEEP = /\[\[sleep:(\d{1,4})\]\]/g;
const PLAN_EDIT = /\[\[plan-edit:([^\]]{1,300})\]\]/g;

export const WATER_MIN_ML = 50;
export const WATER_MAX_ML = 3000;
export const SLEEP_MIN = 60;
export const SLEEP_MAX = 900;

const toNum = (s: string) => Number(s.replace(',', '.'));

/** Finder koderne, fjerner dem fra teksten og tjekker tallene. `knownWorkoutIds`: kun træninger, appen har vist coachen. */
export function extractChatActions(text: string, knownWorkoutIds: readonly string[]): { text: string; actions: ChatActions } {
  const rawFoods: unknown[] = [];
  const rawWorkouts: unknown[] = [];
  const deletes: string[] = [];
  let waterMl: number | null = null;
  let sleepMin: number | null = null;
  let planEdit: string | null = null;

  let clean = text
    .replace(FOOD, (_m, name: string, amount: string, kcal: string, p: string, c: string, f: string) => {
      rawFoods.push({ name, amount, kcal: toNum(kcal), proteinG: toNum(p), carbsG: toNum(c), fatG: toNum(f) });
      return '';
    })
    .replace(WORKOUT, (_m, name: string, type: string, minutes: string, met: string) => {
      rawWorkouts.push({ name, type, minutes: toNum(minutes), met: toNum(met), exercises: [] });
      return '';
    })
    .replace(DELETE, (_m, id: string) => {
      if (knownWorkoutIds.includes(id) && !deletes.includes(id)) deletes.push(id);
      return '';
    })
    .replace(WATER, (_m, ml: string) => {
      const n = Number(ml);
      if (waterMl === null && n >= WATER_MIN_ML && n <= WATER_MAX_ML) waterMl = n;
      return '';
    })
    .replace(SLEEP, (_m, min: string) => {
      const n = Number(min);
      if (sleepMin === null && n >= SLEEP_MIN && n <= SLEEP_MAX) sleepMin = n;
      return '';
    })
    .replace(PLAN_EDIT, (_m, wish: string) => {
      if (planEdit === null && wish.trim()) planEdit = wish.trim();
      return '';
    });
  clean = clean.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

  return {
    text: clean,
    actions: {
      // Samme kontrol som i madlog- og træningslog-chatten (navne, grænser for kcal, minutter og MET).
      foods: parseFoodItems(rawFoods) ?? [],
      workouts: parseWorkouts(rawWorkouts) ?? [],
      deletes,
      waterMl,
      sleepMin,
      planEdit,
    },
  };
}

export function hasActions(a: ChatActions): boolean {
  return a.foods.length > 0 || a.workouts.length > 0 || a.deletes.length > 0 || a.waterMl !== null || a.sleepMin !== null || a.planEdit !== null;
}

/** Regler til coachen. `hasMealPlan`: kun da giver det mening at foreslå at ændre kostplanen. */
export function chatActionsPrompt(hasMealPlan: boolean): string[] {
  return [
    'HANDLINGER I APPEN: Du kan rette og tilføje i appen, når brugeren beder om det. Skriv koderne nedenfor, hver på sin egen linje sidst i svaret. Appen viser en knap for hver, og intet ændres, før brugeren trykker. Sig derfor aldrig, at du allerede har gemt eller ændret noget – sig fx "Tryk på knappen for at gemme".',
    '- Mad brugeren har spist (tilføj til "Spist i dag"): [[food:navn|mængde|kcal|protein g|kulhydrat g|fedt g]], én kode pr. ret, fx [[food:Snickers|1 bar (50 g)|245|4|30|12]]. Brug realistiske skøn.',
    '- Træning brugeren har lavet i dag: [[workout:navn|type|minutter|MET]], type er cardio, strength, sport eller other, MET fra Compendium of Physical Activities, fx [[workout:Løb 5 km|cardio|30|9.8]].',
    '- Slet en træning, der er registreret forkert eller to gange: [[workout-delete:id]] (id fra listen over seneste træninger).',
    `- Vand drukket: [[water:ml]], fx [[water:500]] (${WATER_MIN_ML}–${WATER_MAX_ML} ml).`,
    '- Nattens søvn: [[sleep:minutter]], fx 7 t 30 min = [[sleep:450]].',
    hasMealPlan
      ? '- Ændring af kostplanen: [[plan-edit:ønsket]]. Skriv ønsket færdigt og præcist (retter, mængder i gram, tidspunkter), for appen sender det straks til kostplan-chatten, som laver planen om.'
      : '- Brugeren har ingen kostplan endnu; foreslå at lave en, hvis det er relevant.',
    'Brug kun koderne, når brugeren selv beder om at logge, rette, tilføje eller slette. Er du i tvivl om, hvad de mener, så spørg først.',
  ];
}
