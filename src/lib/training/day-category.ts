/**
 * Hvilken slags styrkepas en dag er (til billedet øverst): push, pull, ben, overkrop eller underkrop.
 * Ud fra skabelonens id og ellers ord i navn/fokus på de fire sprog (også AI-planer).
 */
export type DayCategory = 'push' | 'pull' | 'legs' | 'upper' | 'lower';

const BY_ID: Record<string, DayCategory> = { push: 'push', pull: 'pull', legs: 'legs', upper: 'upper', lower: 'lower' };

const WORDS: readonly (readonly [RegExp, DayCategory])[] = [
  [/(^|\s)push|bryst|chest|bröst|صدر/, 'push'],
  [/(^|\s)pull|ryg\b|(^|\s)back|rygg|ظهر/, 'pull'],
  [/overkrop|upper|överkropp|الجزء العلوي/, 'upper'],
  [/underkrop|lower|underkropp|الجزء السفلي/, 'lower'],
  [/(^|\s)ben(\s|$)|benpas|(^|\s)legs?(\s|$)|leg day|(^|\s)ben-|أرجل|ساقين/, 'legs'],
];

export function dayCategory(day: { id: string; name: string; focus?: string }): DayCategory | null {
  const byId = BY_ID[day.id];
  if (byId) return byId;
  const name = day.name.toLowerCase();
  // Helkrop har ingen enkelt kategori – der bruges de almindelige styrkefotos.
  if (/helkrop|full ?body|helkropp|الجسم كامل/.test(name)) return null;
  // Navnet først (fx "Push"), så fokus – men kun hvis fokus peger på én kategori.
  for (const [re, cat] of WORDS) if (re.test(name)) return cat;
  const focus = (day.focus ?? '').toLowerCase();
  const hits = new Set(WORDS.filter(([re]) => re.test(focus)).map(([, cat]) => cat));
  return hits.size === 1 ? [...hits][0] : null;
}
