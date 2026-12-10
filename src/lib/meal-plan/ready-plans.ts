import type { Language } from '@/i18n/detect';

import { DEFAULT_EATING, toMinutes, fromMinutes, windowMinutes, type EatingTimes } from '../eating-times';
import { isFoodAllowed, type DietPreferences, type FoodTag } from '../diet';
import { FOODS, type BaseLanguage, type FoodId } from './ready-foods';
import { EXTRA_NAMES } from './ready-names';
import type { Meal, MealOption, MealPlan, MealSlot } from './types';

/**
 * Færdige kostplaner uden AI (version 1.1).
 * Hver ret er en liste af fødevarer i gram. Retten skaleres, så den rammer
 * måltidets andel af brugerens daglige kcal, og tallene regnes ud fra mængderne.
 */

interface Dish {
  name: Record<BaseLanguage, string>;
  /** Fødevare → gram ved "grundportionen". */
  items: [FoodId, number][];
}

const d = (da: string, sv: string, en: string, ar: string, items: [FoodId, number][]): Dish => ({
  name: { da, sv, en, ar },
  items,
});

export const DISHES = {
  // Morgenmad
  oatsBerries: d('Havregrød med bær', 'Havregrynsgröt med bär', 'Porridge with berries', 'عصيدة الشوفان مع التوت', [['oats', 60], ['milk', 250], ['berries', 100]]),
  skyrBowl: d('Skyr med bær og havregryn', 'Kvarg med bär och havregryn', 'Skyr with berries and oats', 'سكير مع التوت والشوفان', [['skyr', 250], ['berries', 100], ['oats', 40]]),
  ryeEgg: d('Rugbrød med æg og ost', 'Rågbröd med ägg och ost', 'Rye bread with egg and cheese', 'خبز الجاودار مع البيض والجبن', [['ryeBread', 100], ['egg', 110], ['cheese', 20]]),
  veganOats: d('Havregrød med sojadrik og peanutbutter', 'Gröt med sojadryck och jordnötssmör', 'Porridge with soy drink and peanut butter', 'عصيدة بحليب الصويا وزبدة الفول السوداني', [['oats', 60], ['soyDrink', 250], ['berries', 100], ['peanutButter', 15]]),
  quickYogurt: d('Skyr med banan og mandler', 'Kvarg med banan och mandlar', 'Skyr with banana and almonds', 'سكير مع الموز واللوز', [['skyr', 200], ['banana', 120], ['nuts', 20]]),
  budgetOats: d('Havregrød med banan', 'Havregrynsgröt med banan', 'Porridge with banana', 'عصيدة الشوفان مع الموز', [['oats', 70], ['milk', 250], ['banana', 120]]),
  // Frokost
  chickenRice: d('Kylling med ris og grønt', 'Kyckling med ris och grönsaker', 'Chicken with rice and vegetables', 'دجاج مع أرز وخضار', [['chicken', 125], ['rice', 70], ['vegMix', 150], ['oliveOil', 5]]),
  tunaRye: d('Rugbrød med tun og salat', 'Rågbröd med tonfisk och sallad', 'Rye bread with tuna and salad', 'خبز الجاودار مع التونة والسلطة', [['ryeBread', 100], ['tuna', 100], ['salad', 100]]),
  tofuWrap: d('Wrap med tofu og hummus', 'Wrap med tofu och hummus', 'Tofu and hummus wrap', 'لفافة التوفو والحمص', [['tortilla', 60], ['tofu', 100], ['hummus', 40], ['salad', 100]]),
  lentilSoup: d('Linsesuppe med rugbrød', 'Linssoppa med rågbröd', 'Lentil soup with rye bread', 'شوربة العدس مع خبز الجاودار', [['lentils', 70], ['tomatoes', 200], ['onion', 50], ['oliveOil', 5], ['ryeBread', 50]]),
  chickpeaSalad: d('Kikærtesalat med brød', 'Kikärtssallad med bröd', 'Chickpea salad with bread', 'سلطة الحمص مع الخبز', [['chickpeas', 150], ['salad', 150], ['oliveOil', 10], ['wholeBread', 50]]),
  cottageRye: d('Rugbrød med hytteost og salat', 'Rågbröd med keso och sallad', 'Rye bread with cottage cheese', 'خبز الجاودار مع جبن القريش', [['ryeBread', 100], ['cottage', 150], ['salad', 100]]),
  turkeyWrap: d('Wrap med kalkun og hummus', 'Wrap med kalkon och hummus', 'Turkey and hummus wrap', 'لفافة الديك الرومي والحمص', [['tortilla', 60], ['turkeyCuts', 80], ['hummus', 30], ['salad', 100]]),
  // Mellemmåltid
  appleNuts: d('Æble og mandler', 'Äpple och mandlar', 'Apple and almonds', 'تفاح ولوز', [['apple', 150], ['nuts', 25]]),
  skyrBerries: d('Skyr med bær', 'Kvarg med bär', 'Skyr with berries', 'سكير مع التوت', [['skyr', 200], ['berries', 100]]),
  cottageApple: d('Hytteost med æble', 'Keso med äpple', 'Cottage cheese with apple', 'جبن قريش مع التفاح', [['cottage', 150], ['apple', 150]]),
  pbBread: d('Brød med peanutbutter og banan', 'Bröd med jordnötssmör och banan', 'Bread with peanut butter and banana', 'خبز مع زبدة الفول السوداني والموز', [['wholeBread', 50], ['peanutButter', 20], ['banana', 120]]),
  soyYogurtNuts: d('Sojayoghurt med mandler', 'Sojayoghurt med mandlar', 'Soy yogurt with almonds', 'زبادي الصويا مع اللوز', [['soyYogurt', 200], ['nuts', 20], ['berries', 50]]),
  // Aftensmad
  salmonPotato: d('Laks med kartofler og broccoli', 'Lax med potatis och broccoli', 'Salmon with potatoes and broccoli', 'سلمون مع البطاطس والبروكلي', [['salmon', 125], ['potato', 250], ['broccoli', 150]]),
  bolognese: d('Pasta bolognese', 'Pasta bolognese', 'Pasta bolognese', 'معكرونة بولونيز', [['mince', 125], ['pasta', 80], ['tomatoes', 200], ['onion', 50]]),
  chickenPotato: d('Kylling med kartofler og grønt', 'Kyckling med potatis och grönsaker', 'Chicken with potatoes and vegetables', 'دجاج مع البطاطس والخضار', [['chicken', 150], ['potato', 250], ['vegMix', 200], ['oliveOil', 10]]),
  lentilDahl: d('Linsedahl med ris', 'Linsdahl med ris', 'Lentil dahl with rice', 'دال العدس مع الأرز', [['lentils', 80], ['rice', 60], ['tomatoes', 200], ['onion', 50], ['oliveOil', 10]]),
  chiliSin: d('Chili sin carne med ris', 'Chili sin carne med ris', 'Chili sin carne with rice', 'تشيلي نباتي مع الأرز', [['kidneyBeans', 200], ['rice', 60], ['tomatoes', 200], ['onion', 50], ['oliveOil', 5]]),
  tofuStirFry: d('Wok med tofu og ris', 'Wok med tofu och ris', 'Tofu stir-fry with rice', 'توفو مقلي مع الأرز', [['tofu', 200], ['rice', 70], ['vegMix', 200], ['oliveOil', 10]]),
  codRice: d('Torsk med ris og broccoli', 'Torsk med ris och broccoli', 'Cod with rice and broccoli', 'سمك القد مع الأرز والبروكلي', [['cod', 175], ['rice', 70], ['broccoli', 150], ['oliveOil', 10]]),
  omelet: d('Omelet med kartofler og salat', 'Omelett med potatis och sallad', 'Omelette with potatoes and salad', 'عجة مع البطاطس والسلطة', [['egg', 165], ['potato', 200], ['salad', 100], ['cheese', 20]]),
} satisfies Record<string, Dish>;

export type DishId = keyof typeof DISHES;

export const READY_PLAN_IDS = ['classic', 'vegetarian', 'highProtein', 'budget', 'quick'] as const;
export type ReadyPlanId = (typeof READY_PLAN_IDS)[number];

interface PlanTemplate {
  meals: { slot: MealSlot; share: number; dishes: DishId[] }[];
}

/** Måltidernes andel af dagen: morgen 25 %, frokost 30 %, mellemmåltid 15 %, aften 30 %. */
const TEMPLATES: Record<ReadyPlanId, PlanTemplate> = {
  classic: {
    meals: [
      { slot: 'breakfast', share: 0.25, dishes: ['oatsBerries', 'ryeEgg'] },
      { slot: 'lunch', share: 0.3, dishes: ['chickenRice', 'tunaRye'] },
      { slot: 'snack', share: 0.15, dishes: ['appleNuts', 'skyrBerries'] },
      { slot: 'dinner', share: 0.3, dishes: ['salmonPotato', 'bolognese'] },
    ],
  },
  vegetarian: {
    meals: [
      { slot: 'breakfast', share: 0.25, dishes: ['skyrBowl', 'veganOats'] },
      { slot: 'lunch', share: 0.3, dishes: ['chickpeaSalad', 'lentilSoup', 'tofuWrap'] },
      { slot: 'snack', share: 0.15, dishes: ['skyrBerries', 'soyYogurtNuts'] },
      { slot: 'dinner', share: 0.3, dishes: ['lentilDahl', 'tofuStirFry', 'omelet'] },
    ],
  },
  highProtein: {
    meals: [
      { slot: 'breakfast', share: 0.25, dishes: ['skyrBowl', 'ryeEgg'] },
      { slot: 'lunch', share: 0.3, dishes: ['chickenRice', 'cottageRye'] },
      { slot: 'snack', share: 0.15, dishes: ['cottageApple', 'skyrBerries'] },
      { slot: 'dinner', share: 0.3, dishes: ['chickenPotato', 'codRice'] },
    ],
  },
  budget: {
    meals: [
      { slot: 'breakfast', share: 0.25, dishes: ['budgetOats', 'ryeEgg'] },
      { slot: 'lunch', share: 0.3, dishes: ['lentilSoup', 'tunaRye'] },
      { slot: 'snack', share: 0.15, dishes: ['pbBread', 'skyrBerries'] },
      { slot: 'dinner', share: 0.3, dishes: ['chiliSin', 'bolognese'] },
    ],
  },
  quick: {
    meals: [
      { slot: 'breakfast', share: 0.25, dishes: ['quickYogurt', 'skyrBowl'] },
      { slot: 'lunch', share: 0.3, dishes: ['turkeyWrap', 'cottageRye'] },
      { slot: 'snack', share: 0.15, dishes: ['appleNuts', 'pbBread'] },
      { slot: 'dinner', share: 0.3, dishes: ['omelet', 'bolognese'] },
    ],
  },
};

const PIECE_UNIT: Record<BaseLanguage, string> = { da: ' stk', sv: ' st', en: ' pcs', ar: '' };

const isBase = (lang: Language): lang is BaseLanguage => lang === 'da' || lang === 'sv' || lang === 'en' || lang === 'ar';
const pieceUnit = (lang: Language) => (isBase(lang) ? PIECE_UNIT[lang] : EXTRA_NAMES[lang]?.pieceUnit ?? PIECE_UNIT.en);
const foodName = (id: FoodId, lang: Language) => (isBase(lang) ? FOODS[id].name[lang] : EXTRA_NAMES[lang]?.foods[id] ?? FOODS[id].name.en);
const dishName = (id: DishId, lang: Language) =>
  isBase(lang) ? DISHES[id].name[lang] : EXTRA_NAMES[lang]?.dishes[id as keyof NonNullable<(typeof EXTRA_NAMES)['de']>['dishes']] ?? DISHES[id].name.en;

/** 1.5 → "1,5" på dansk/svensk og "1.5" på engelsk/arabisk (så indkøbslisten kan lægge sammen). */
export function formatPieces(n: number, lang: Language): string {
  const text = String(n);
  const comma = lang === 'da' || lang === 'sv' || (!isBase(lang) && EXTRA_NAMES[lang]?.decimalComma);
  return comma ? text.replace('.', ',') : text;
}

const roundTo = (value: number, step: number) => Math.max(step, Math.round(value / step) * step);

/** Én ret skaleret til et kcal-mål. Mængder afrundes (5 g, ½ stk.), og tallene regnes ud fra de afrundede mængder. */
export function buildOption(id: DishId, targetKcal: number, lang: Language): MealOption {
  const dish = DISHES[id];
  const baseKcal = dish.items.reduce((sum, [food, g]) => sum + (FOODS[food].kcal * g) / 100, 0);
  const factor = targetKcal / baseKcal;

  let kcal = 0;
  let protein = 0;
  let carbs = 0;
  let fat = 0;
  const tags = new Set<FoodTag>();
  const ingredients = dish.items.map(([foodId, baseG]) => {
    const food = FOODS[foodId];
    const pieceG = 'pieceG' in food ? food.pieceG : undefined;
    const pieces = pieceG ? roundTo((baseG * factor) / pieceG, 0.5) : 0;
    const grams = pieceG ? pieces * pieceG : roundTo(baseG * factor, 5);
    kcal += (food.kcal * grams) / 100;
    protein += (food.protein * grams) / 100;
    carbs += (food.carbs * grams) / 100;
    fat += (food.fat * grams) / 100;
    food.tags.forEach((t) => tags.add(t));
    const amount = pieceG ? `${formatPieces(pieces, lang)}${pieceUnit(lang)}` : `${grams} g`;
    return `${amount} ${foodName(foodId, lang)}`;
  });

  return {
    name: dishName(id, lang),
    kcal: Math.round(kcal),
    proteinG: Math.round(protein),
    carbsG: Math.round(carbs),
    fatG: Math.round(fat),
    ingredients,
    tags: [...tags],
  };
}

/**
 * Bygger en færdig plan til brugerens kcal. Retter, der strider mod kostform eller
 * fravalg, fjernes (samme regel som for AI-planer). Returnerer null, hvis et måltid
 * står uden retter – så passer planen ikke til brugeren.
 */
export function buildReadyPlan(
  id: ReadyPlanId,
  targetKcal: number,
  prefs: DietPreferences,
  lang: Language,
  eating?: EatingTimes,
): MealPlan | null {
  const meals: Meal[] = [];
  const times = mealTimes(eating);
  for (const [k, m] of TEMPLATES[id].meals.entries()) {
    const options = m.dishes
      .map((dish) => buildOption(dish, targetKcal * m.share, lang))
      .filter((o) => isFoodAllowed(o, prefs));
    if (options.length === 0) return null;
    meals.push({ slot: m.slot, time: times[k], options });
  }
  return { targetKcal, meals, readyPlan: id };
}

/** Vejledende tider for de 4 måltider: første, ca. 40 % og 70 % inde i dagen, sidste. Afrundet til kvarter. */
export function mealTimes(eating?: EatingTimes): string[] {
  const { first, last } = eating?.mode === 'set' ? eating : DEFAULT_EATING;
  const span = windowMinutes(first, last);
  const at = (part: number) => fromMinutes(Math.round((toMinutes(first) + span * part) / 15) * 15);
  return [first, at(0.4), at(0.7), last];
}

/** Planens tal med de første retter, til kortene i oversigten. */
export function planSummary(plan: MealPlan) {
  return plan.meals.reduce(
    (sum, meal) => ({ kcal: sum.kcal + meal.options[0].kcal, proteinG: sum.proteinG + meal.options[0].proteinG }),
    { kcal: 0, proteinG: 0 },
  );
}
