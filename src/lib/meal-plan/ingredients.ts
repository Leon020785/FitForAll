/**
 * Ingredienser som "60 g havregryn" → mængde + navn, og en indkøbsliste,
 * der lægger ens varer sammen og grupperer dem efter afdeling i butikken.
 */

export interface IngredientParts {
  amount: string;
  name: string;
}

const UNIT = '(g|kg|ml|dl|cl|l|stk|st|pcs|skiver?|skivor|slices?|spsk|tsk|msk|tbsp|tsp)';
const PATTERN = new RegExp(`^\\s*(\\d+(?:[.,]\\d+)?|½|¼|¾)\\s*(?:${UNIT}\\.?)?\\s+(.+)$`, 'i');
const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75 };

/** "60 g havregryn" → { amount: "60 g", name: "havregryn" }. Uden mængde: hele teksten som navn. */
export function splitIngredient(text: string): IngredientParts {
  const m = PATTERN.exec(text.trim());
  if (!m) return { amount: '', name: text.trim() };
  return { amount: [m[1], m[2]].filter(Boolean).join(' '), name: m[3].trim() };
}

export const CATEGORIES = ['produce', 'meatFish', 'dairyEggs', 'pantry', 'other'] as const;
export type Category = (typeof CATEGORIES)[number];

/** Nøgleord på dansk, svensk og engelsk. Ukendte varer havner under "Andet". */
const KEYWORDS: [Category, string[]][] = [
  ['meatFish', ['kylling', 'okse', 'svin', 'kalkun', 'laks', 'torsk', 'tun', 'reje', 'fisk', 'kød', 'chicken', 'beef', 'pork', 'turkey', 'salmon', 'cod', 'tuna', 'shrimp', 'fish', 'meat', 'kyckling', 'nötkött', 'fläsk', 'lax', 'räk', 'kött']],
  ['dairyEggs', ['mælk', 'skyr', 'yoghurt', 'ost', 'æg', 'smør', 'fløde', 'kvark', 'milk', 'yogurt', 'cheese', 'egg', 'butter', 'cream', 'mjölk', 'ägg', 'smör', 'grädde', 'kvarg', 'keso']],
  ['produce', ['bær', 'banan', 'æble', 'broccoli', 'kartof', 'salat', 'spinat', 'tomat', 'agurk', 'løg', 'gulerod', 'avocado', 'frugt', 'grønt', 'peberfrugt', 'citron', 'berr', 'banana', 'apple', 'potato', 'spinach', 'tomato', 'onion', 'carrot', 'fruit', 'vegetable', 'lettuce', 'lemon', 'bär', 'äpple', 'potatis', 'lök', 'morot', 'grönsak', 'frukt', 'gurka', 'sallad']],
  ['pantry', ['havre', 'ris', 'pasta', 'brød', 'mel', 'olie', 'nød', 'mandl', 'bønne', 'linse', 'müsli', 'mysli', 'oat', 'rice', 'bread', 'flour', 'oil', 'nut', 'bean', 'lentil', 'bröd', 'olja', 'nöt', 'böna', 'bönor', 'honning', 'honey', 'hummus']],
];

export function categorize(name: string): Category {
  const n = name.toLowerCase();
  for (const [cat, words] of KEYWORDS) if (words.some((w) => n.includes(w))) return cat;
  return 'other';
}

export interface ShoppingItem {
  key: string;
  name: string;
  amount: string;
  category: Category;
}

const toNumber = (s: string): number | null => (FRACTIONS[s] ?? (/^\d+(?:[.,]\d+)?$/.test(s) ? Number(s.replace(',', '.')) : null));

/** Lægger ens varer sammen. Mængder med forskellig enhed skrives efter hinanden (fx "1 tsk + 2 g"). */
export function buildShoppingList(ingredients: string[]): ShoppingItem[] {
  const map = new Map<string, { name: string; units: Map<string, number | null>; order: string[] }>();
  for (const raw of ingredients) {
    const { amount, name } = splitIngredient(raw);
    const clean = name.replace(/\s*\([^)]*\)\s*$/, '').trim();
    const key = clean.toLowerCase();
    const item = map.get(key) ?? { name: clean, units: new Map<string, number | null>(), order: [] as string[] };
    if (amount) {
      const [num, unit = ''] = amount.split(' ');
      const qty = toNumber(num);
      if (!item.units.has(unit)) item.order.push(unit);
      const prev = item.units.get(unit);
      item.units.set(unit, qty === null || prev === null ? null : (prev ?? 0) + qty);
    }
    map.set(key, item);
  }
  return [...map.entries()]
    .map(([key, i]) => ({
      key,
      name: i.name.charAt(0).toUpperCase() + i.name.slice(1),
      amount: i.order
        .map((u) => {
          const q = i.units.get(u);
          return q === null || q === undefined ? u : `${Math.round(q * 10) / 10} ${u}`.trim();
        })
        .join(' + '),
      category: categorize(i.name),
    }))
    .sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.name.localeCompare(b.name));
}
