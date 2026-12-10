/** Sprog, hvis navne står direkte her. */
export type BaseLanguage = 'da' | 'sv' | 'en' | 'ar';

import type { FoodTag } from '../diet';

/**
 * Fødevarer til de færdige kostplaner (uden AI).
 * Næringsværdier pr. 100 g er almindelige gennemsnitstal (afrundet, som i
 * fødevaretabeller). Ret-tallene regnes ud herfra, så kcal og makroer passer til mængderne.
 */
export interface Food {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
  tags: FoodTag[];
  /** Vægt af ét stk. Er den sat, skrives mængden i stk i stedet for gram. */
  pieceG?: number;
  /** Navne på de fire første sprog. Øvrige sprog: ready-names.ts. */
  name: Record<BaseLanguage, string>;
}

export const FOODS = {
  oats: { kcal: 372, protein: 13, carbs: 59, fat: 7, tags: ['plant', 'highCarb'], name: { da: 'havregryn', sv: 'havregryn', en: 'rolled oats', ar: 'شوفان' } },
  milk: { kcal: 46, protein: 3.5, carbs: 4.7, fat: 1.5, tags: ['dairy'], name: { da: 'letmælk', sv: 'mellanmjölk', en: 'low-fat milk', ar: 'حليب قليل الدسم' } },
  soyDrink: { kcal: 33, protein: 3.3, carbs: 0.5, fat: 1.8, tags: ['plant'], name: { da: 'sojadrik (usødet)', sv: 'sojadryck (osötad)', en: 'soy drink (unsweetened)', ar: 'حليب الصويا (غير محلى)' } },
  skyr: { kcal: 63, protein: 11, carbs: 4, fat: 0.2, tags: ['dairy'], name: { da: 'skyr naturel', sv: 'naturell kvarg', en: 'plain skyr', ar: 'سكير سادة' } },
  cottage: { kcal: 93, protein: 12, carbs: 2.7, fat: 4.3, tags: ['dairy'], name: { da: 'hytteost', sv: 'keso', en: 'cottage cheese', ar: 'جبن قريش' } },
  soyYogurt: { kcal: 50, protein: 4, carbs: 2, fat: 2.5, tags: ['plant'], name: { da: 'sojayoghurt naturel', sv: 'sojayoghurt naturell', en: 'plain soy yogurt', ar: 'زبادي الصويا سادة' } },
  cheese: { kcal: 275, protein: 29, carbs: 0, fat: 17, tags: ['dairy'], name: { da: 'ost 30+', sv: 'ost 17 %', en: 'reduced-fat cheese', ar: 'جبن قليل الدسم' } },
  egg: { kcal: 143, protein: 12.6, carbs: 0.7, fat: 9.5, tags: ['egg'], pieceG: 55, name: { da: 'æg', sv: 'ägg', en: 'eggs', ar: 'بيض' } },
  berries: { kcal: 45, protein: 1, carbs: 8, fat: 0.4, tags: ['plant'], name: { da: 'bær (frosne)', sv: 'bär (frysta)', en: 'berries (frozen)', ar: 'توت (مجمد)' } },
  banana: { kcal: 89, protein: 1.1, carbs: 23, fat: 0.3, tags: ['plant', 'highCarb'], pieceG: 120, name: { da: 'banan', sv: 'banan', en: 'banana', ar: 'موز' } },
  apple: { kcal: 52, protein: 0.3, carbs: 14, fat: 0.2, tags: ['plant'], pieceG: 150, name: { da: 'æble', sv: 'äpple', en: 'apple', ar: 'تفاح' } },
  nuts: { kcal: 590, protein: 21, carbs: 9, fat: 50, tags: ['plant'], name: { da: 'mandler', sv: 'mandlar', en: 'almonds', ar: 'لوز' } },
  peanutButter: { kcal: 600, protein: 25, carbs: 15, fat: 50, tags: ['plant'], name: { da: 'peanutbutter', sv: 'jordnötssmör', en: 'peanut butter', ar: 'زبدة الفول السوداني' } },
  ryeBread: { kcal: 215, protein: 6, carbs: 38, fat: 3, tags: ['plant', 'highCarb'], name: { da: 'rugbrød', sv: 'rågbröd', en: 'rye bread', ar: 'خبز الجاودار' } },
  wholeBread: { kcal: 245, protein: 10, carbs: 41, fat: 3.5, tags: ['plant', 'highCarb'], name: { da: 'fuldkornsbrød', sv: 'fullkornsbröd', en: 'wholegrain bread', ar: 'خبز الحبوب الكاملة' } },
  tortilla: { kcal: 300, protein: 9, carbs: 48, fat: 7, tags: ['plant', 'highCarb'], pieceG: 60, name: { da: 'fuldkornstortilla', sv: 'fullkornstortilla', en: 'wholegrain tortilla', ar: 'تورتيلا الحبوب الكاملة' } },
  rice: { kcal: 355, protein: 7, carbs: 78, fat: 0.6, tags: ['plant', 'highCarb'], name: { da: 'ris (tørvægt)', sv: 'ris (torrvikt)', en: 'rice (dry weight)', ar: 'أرز (وزن جاف)' } },
  pasta: { kcal: 350, protein: 13, carbs: 64, fat: 2.5, tags: ['plant', 'highCarb'], name: { da: 'fuldkornspasta (tørvægt)', sv: 'fullkornspasta (torrvikt)', en: 'wholegrain pasta (dry weight)', ar: 'معكرونة الحبوب الكاملة (وزن جاف)' } },
  potato: { kcal: 77, protein: 2, carbs: 17, fat: 0.1, tags: ['plant', 'highCarb'], name: { da: 'kartofler', sv: 'potatis', en: 'potatoes', ar: 'بطاطس' } },
  chicken: { kcal: 110, protein: 23, carbs: 0, fat: 1.5, tags: ['meat'], name: { da: 'kyllingebryst', sv: 'kycklingbröst', en: 'chicken breast', ar: 'صدر دجاج' } },
  turkeyCuts: { kcal: 100, protein: 20, carbs: 2, fat: 1.5, tags: ['meat'], name: { da: 'kalkunpålæg', sv: 'kalkonpålägg', en: 'sliced turkey', ar: 'شرائح ديك رومي' } },
  mince: { kcal: 165, protein: 20, carbs: 0, fat: 9, tags: ['meat'], name: { da: 'hakket oksekød 8-10 %', sv: 'nötfärs 10 %', en: 'lean minced beef (10%)', ar: 'لحم بقري مفروم قليل الدهن' } },
  salmon: { kcal: 200, protein: 20, carbs: 0, fat: 13, tags: ['fish'], name: { da: 'laks', sv: 'lax', en: 'salmon', ar: 'سلمون' } },
  cod: { kcal: 80, protein: 18, carbs: 0, fat: 0.7, tags: ['fish'], name: { da: 'torsk', sv: 'torsk', en: 'cod', ar: 'سمك القد' } },
  tuna: { kcal: 105, protein: 24, carbs: 0, fat: 1, tags: ['fish'], name: { da: 'tun i vand (drænet)', sv: 'tonfisk i vatten (avrunnen)', en: 'tuna in water (drained)', ar: 'تونة في الماء (مصفاة)' } },
  tofu: { kcal: 120, protein: 13, carbs: 2, fat: 7, tags: ['plant'], name: { da: 'tofu', sv: 'tofu', en: 'tofu', ar: 'توفو' } },
  lentils: { kcal: 355, protein: 24, carbs: 60, fat: 1.5, tags: ['plant', 'highCarb'], name: { da: 'røde linser (tørvægt)', sv: 'röda linser (torrvikt)', en: 'red lentils (dry weight)', ar: 'عدس أحمر (وزن جاف)' } },
  chickpeas: { kcal: 139, protein: 7, carbs: 22, fat: 2.6, tags: ['plant', 'highCarb'], name: { da: 'kikærter (dåse, drænet)', sv: 'kikärtor (burk, avrunna)', en: 'chickpeas (canned, drained)', ar: 'حمص حب (معلب، مصفى)' } },
  kidneyBeans: { kcal: 110, protein: 7, carbs: 16, fat: 0.6, tags: ['plant', 'highCarb'], name: { da: 'kidneybønner (dåse, drænet)', sv: 'kidneybönor (burk, avrunna)', en: 'kidney beans (canned, drained)', ar: 'فاصوليا حمراء (معلبة، مصفاة)' } },
  hummus: { kcal: 250, protein: 7, carbs: 14, fat: 18, tags: ['plant'], name: { da: 'hummus', sv: 'hummus', en: 'hummus', ar: 'حمص بالطحينة' } },
  broccoli: { kcal: 34, protein: 2.8, carbs: 7, fat: 0.4, tags: ['plant'], name: { da: 'broccoli', sv: 'broccoli', en: 'broccoli', ar: 'بروكلي' } },
  vegMix: { kcal: 50, protein: 2.5, carbs: 8, fat: 0.5, tags: ['plant'], name: { da: 'grøntsagsblanding (frost)', sv: 'grönsaksblandning (fryst)', en: 'mixed vegetables (frozen)', ar: 'خضار مشكلة (مجمدة)' } },
  salad: { kcal: 18, protein: 1, carbs: 3, fat: 0.2, tags: ['plant'], name: { da: 'salat, agurk og tomat', sv: 'sallad, gurka och tomat', en: 'lettuce, cucumber and tomato', ar: 'خس وخيار وطماطم' } },
  tomatoes: { kcal: 22, protein: 1.2, carbs: 3.5, fat: 0.2, tags: ['plant'], name: { da: 'hakkede tomater (dåse)', sv: 'krossade tomater (burk)', en: 'chopped tomatoes (canned)', ar: 'طماطم مقطعة (معلبة)' } },
  onion: { kcal: 40, protein: 1.1, carbs: 9, fat: 0.1, tags: ['plant'], name: { da: 'løg', sv: 'lök', en: 'onion', ar: 'بصل' } },
  oliveOil: { kcal: 884, protein: 0, carbs: 0, fat: 100, tags: ['plant'], name: { da: 'olivenolie', sv: 'olivolja', en: 'olive oil', ar: 'زيت زيتون' } },
} satisfies Record<string, Food>;

export type FoodId = keyof typeof FOODS;
