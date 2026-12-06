/**
 * Fordeling af energi på protein, kulhydrat og fedt (E% = procent af energien).
 * Anbefalede intervaller: Nordic Nutrition Recommendations 2023 (voksne og børn over 2 år),
 * gengivet på sundhed.dk.
 */
export const MACROS = ['protein', 'carbs', 'fat'] as const;
export type Macro = (typeof MACROS)[number];

export const KCAL_PER_G: Record<Macro, number> = { protein: 4, carbs: 4, fat: 9 };
export const NNR_RANGE: Record<Macro, [number, number]> = { protein: [10, 20], carbs: [45, 60], fat: [25, 40] };

export interface MacroGrams {
  proteinG: number;
  carbsG: number;
  fatG: number;
}

export function gramsOf(t: MacroGrams, m: Macro): number {
  return m === 'protein' ? t.proteinG : m === 'carbs' ? t.carbsG : t.fatG;
}

/** Procent af energien fra hvert makro, ud fra grammene. null, når intet er spist. */
export function energyShares(t: MacroGrams): Record<Macro, number> | null {
  const kcal = MACROS.map((m) => gramsOf(t, m) * KCAL_PER_G[m]);
  const total = kcal.reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  const [protein, carbs, fat] = kcal.map((k) => Math.round((k / total) * 100));
  return { protein, carbs, fat };
}
