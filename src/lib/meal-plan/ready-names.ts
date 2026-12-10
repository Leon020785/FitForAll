import type { Language } from '@/i18n/detect';

import type { FoodId } from './ready-foods';

/**
 * Navne på fødevarer og retter i de færdige kostplaner for de sprog, der kom til senere.
 * Dansk, svensk, engelsk og arabisk står direkte i ready-foods.ts / ready-plans.ts.
 * Mangler et navn her, vises det engelske.
 */
type DishKey =
  | 'oatsBerries' | 'skyrBowl' | 'ryeEgg' | 'veganOats' | 'quickYogurt' | 'budgetOats'
  | 'chickenRice' | 'tunaRye' | 'tofuWrap' | 'lentilSoup' | 'chickpeaSalad' | 'cottageRye' | 'turkeyWrap'
  | 'appleNuts' | 'skyrBerries' | 'cottageApple' | 'pbBread' | 'soyYogurtNuts'
  | 'salmonPotato' | 'bolognese' | 'chickenPotato' | 'lentilDahl' | 'chiliSin' | 'tofuStirFry' | 'codRice' | 'omelet';

export interface ExtraNames {
  pieceUnit: string;
  /** Skrives decimaler med komma (1,5) i stedet for punktum (1.5)? */
  decimalComma: boolean;
  foods: Record<FoodId, string>;
  dishes: Record<DishKey, string>;
}

export const EXTRA_NAMES: Partial<Record<Language, ExtraNames>> = {
  de: {
    pieceUnit: ' Stk.',
    decimalComma: true,
    foods: {
      oats: 'Haferflocken', milk: 'fettarme Milch', soyDrink: 'Sojadrink (ungesüßt)', skyr: 'Skyr natur', cottage: 'Hüttenkäse',
      soyYogurt: 'Sojajoghurt natur', cheese: 'fettreduzierter Käse', egg: 'Eier', berries: 'Beeren (tiefgekühlt)', banana: 'Banane',
      apple: 'Apfel', nuts: 'Mandeln', peanutButter: 'Erdnussbutter', ryeBread: 'Roggenvollkornbrot', wholeBread: 'Vollkornbrot',
      tortilla: 'Vollkorn-Tortilla', rice: 'Reis (Trockengewicht)', pasta: 'Vollkornnudeln (Trockengewicht)', potato: 'Kartoffeln',
      chicken: 'Hähnchenbrust', turkeyCuts: 'Putenaufschnitt', mince: 'mageres Rinderhack (10 %)', salmon: 'Lachs', cod: 'Kabeljau',
      tuna: 'Thunfisch in Wasser (abgetropft)', tofu: 'Tofu', lentils: 'rote Linsen (Trockengewicht)', chickpeas: 'Kichererbsen (Dose, abgetropft)',
      kidneyBeans: 'Kidneybohnen (Dose, abgetropft)', hummus: 'Hummus', broccoli: 'Brokkoli', vegMix: 'Gemüsemischung (tiefgekühlt)',
      salad: 'Salat, Gurke und Tomate', tomatoes: 'gehackte Tomaten (Dose)', onion: 'Zwiebel', oliveOil: 'Olivenöl',
    },
    dishes: {
      oatsBerries: 'Haferbrei mit Beeren', skyrBowl: 'Skyr mit Beeren und Haferflocken', ryeEgg: 'Roggenbrot mit Ei und Käse',
      veganOats: 'Haferbrei mit Sojadrink und Erdnussbutter', quickYogurt: 'Skyr mit Banane und Mandeln', budgetOats: 'Haferbrei mit Banane',
      chickenRice: 'Hähnchen mit Reis und Gemüse', tunaRye: 'Roggenbrot mit Thunfisch und Salat', tofuWrap: 'Wrap mit Tofu und Hummus',
      lentilSoup: 'Linsensuppe mit Roggenbrot', chickpeaSalad: 'Kichererbsensalat mit Brot', cottageRye: 'Roggenbrot mit Hüttenkäse und Salat',
      turkeyWrap: 'Wrap mit Pute und Hummus', appleNuts: 'Apfel und Mandeln', skyrBerries: 'Skyr mit Beeren', cottageApple: 'Hüttenkäse mit Apfel',
      pbBread: 'Brot mit Erdnussbutter und Banane', soyYogurtNuts: 'Sojajoghurt mit Mandeln', salmonPotato: 'Lachs mit Kartoffeln und Brokkoli',
      bolognese: 'Nudeln Bolognese', chickenPotato: 'Hähnchen mit Kartoffeln und Gemüse', lentilDahl: 'Linsen-Dal mit Reis',
      chiliSin: 'Chili sin Carne mit Reis', tofuStirFry: 'Tofu aus dem Wok mit Reis', codRice: 'Kabeljau mit Reis und Brokkoli',
      omelet: 'Omelett mit Kartoffeln und Salat',
    },
  },
};
