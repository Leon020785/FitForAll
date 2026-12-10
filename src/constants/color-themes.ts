/**
 * Farvetemaer: 6 paletter × 3 energiniveauer, i lyst og mørkt tema.
 * Ren logik uden telefon-afhængigheder (kan testes). theme.ts bruger den ved start.
 *
 * Hver palet har tre farver:
 *  a1 = hovedfarve (knapper, valgte ting, links)
 *  a2 = anden farve (slutningen af kalorieringen, baggrundens nederste toning)
 *  a3 = varm farve (forbrænding)
 */

export const COLOR_THEMES = ['blue', 'petrol', 'indigo', 'sage', 'rose', 'ocean'] as const;
export type ColorTheme = (typeof COLOR_THEMES)[number];

export const ENERGY_LEVELS = ['calm', 'standard', 'vivid'] as const;
export type Energy = (typeof ENERGY_LEVELS)[number];
/** 'auto' = efter alder: 60+ får rolig, alle andre standard. */
export type EnergyChoice = Energy | 'auto';

type Trio = readonly [string, string, string];

export const PALETTES: Record<ColorTheme, Record<Energy, Trio>> = {
  blue: {
    calm: ['#4A72B0', '#5FA39A', '#D9A066'],
    standard: ['#2F6BD8', '#14A38B', '#F2994A'],
    vivid: ['#1F5BFF', '#00B894', '#FF8A3D'],
  },
  petrol: {
    calm: ['#3F7F86', '#D9907A', '#D8B860'],
    standard: ['#0E7C86', '#F07A5A', '#F2C14E'],
    vivid: ['#00838F', '#FF6B4A', '#FFC53D'],
  },
  indigo: {
    calm: ['#6466B8', '#6BAA94', '#DCA27E'],
    standard: ['#5457D6', '#2FB38A', '#F4A261'],
    vivid: ['#4B3BFF', '#12C48B', '#FF8C42'],
  },
  sage: {
    calm: ['#6E8B74', '#C9A27A', '#8AA3B8'],
    standard: ['#4F7A5A', '#D08C4F', '#5B8DB8'],
    vivid: ['#2F8F55', '#F08A3C', '#3C8BD9'],
  },
  rose: {
    calm: ['#A0617A', '#7E8FB3', '#D6A86B'],
    standard: ['#B5426F', '#5C7CC4', '#E8A33D'],
    vivid: ['#D81B60', '#3D6BE0', '#FFA726'],
  },
  ocean: {
    calm: ['#3D6E8F', '#D98A7A', '#7DB3A6'],
    standard: ['#1D5C8C', '#F26D5B', '#3FB39A'],
    vivid: ['#0B5FA5', '#FF5A47', '#1EC9A0'],
  },
};

export const DEFAULT_COLOR_THEME: ColorTheme = 'blue';
/** Alder, hvor 'auto' skifter til rolige farver. */
export const CALM_FROM_AGE = 60;

export const parseColorTheme = (v: string | null | undefined): ColorTheme =>
  COLOR_THEMES.includes(v as ColorTheme) ? (v as ColorTheme) : DEFAULT_COLOR_THEME;

export const parseEnergyChoice = (v: string | null | undefined): EnergyChoice =>
  v === 'auto' || ENERGY_LEVELS.includes(v as Energy) ? (v as EnergyChoice) : 'auto';

/** Energi efter alder. Ukendt alder giver standard. */
export const energyForAge = (age: number | null | undefined): Energy =>
  typeof age === 'number' && age >= CALM_FROM_AGE ? 'calm' : 'standard';

export const resolveEnergy = (choice: EnergyChoice, age: number | null | undefined): Energy =>
  choice === 'auto' ? energyForAge(age) : choice;

// --- Farvematematik -------------------------------------------------------

function toRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

function toHex([r, g, b]: number[]): string {
  return '#' + [r, g, b].map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** Blander a mod b. amount 0 = a, 1 = b. */
export function mix(a: string, b: string, amount: number): string {
  const x = toRgb(a);
  const y = toRgb(b);
  return toHex(x.map((c, i) => c + (y[i] - c) * amount));
}

function luminance(hex: string): number {
  const [r, g, b] = toRgb(hex).map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Kontrastforhold (WCAG), 1–21. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Gør farven mørkere (mod sort) eller lysere (mod hvid), til kontrasten mod bg er mindst min. */
export function ensureContrast(color: string, bg: string, min: number): string {
  const toward = luminance(bg) > 0.5 ? '#000000' : '#FFFFFF';
  let c = color;
  for (let step = 0; step < 40 && contrast(c, bg) < min; step++) c = mix(c, toward, 0.05);
  return c;
}

// --- Fra palet til appens farver --------------------------------------------

const WHITE = '#FFFFFF';
export const DARK_BG = '#0E1013';
export const DARK_CARD = '#181B20';

/** De farver i designsystemet, som temaet styrer. Resten er fælles. */
export interface ThemeTokens {
  accent: string;
  accentDark: string;
  accentTint: string;
  lavender: string;
  fgViolet: string;
  ringStart: string;
  ringEnd: string;
  ringTrack: string;
  burn: string;
  bgTop: string;
  bgBottom: string;
  motivationStart: string;
  motivationEnd: string;
}

/**
 * Regner temaets farver ud. Hvid tekst på knapper skal altid kunne læses (≥ 4,5:1),
 * og links/tekst i hovedfarven skal kunne læses på kortene.
 */
export function themeTokens(theme: ColorTheme, energy: Energy, dark: boolean): ThemeTokens {
  const [a1, a2, a3] = PALETTES[theme][energy];
  const accent = ensureContrast(a1, WHITE, 4.5);
  if (!dark) {
    return {
      accent,
      accentDark: ensureContrast(mix(a1, '#000000', 0.2), WHITE, 6),
      accentTint: mix(a1, WHITE, 0.9),
      lavender: mix(a1, WHITE, 0.87),
      fgViolet: ensureContrast(mix(a1, '#000000', 0.3), mix(a1, WHITE, 0.87), 6),
      ringStart: mix(a1, WHITE, 0.2),
      ringEnd: a2,
      ringTrack: mix(a1, WHITE, 0.88),
      burn: a3,
      bgTop: mix(a1, WHITE, 0.92),
      bgBottom: mix(a2, WHITE, 0.9),
      motivationStart: mix(a1, WHITE, 0.92),
      motivationEnd: mix(a2, WHITE, 0.9),
    };
  }
  const tint = mix(a1, DARK_CARD, 0.8);
  return {
    accent,
    accentDark: ensureContrast(mix(a1, WHITE, 0.6), DARK_CARD, 7),
    accentTint: tint,
    lavender: mix(a1, DARK_CARD, 0.82),
    fgViolet: ensureContrast(mix(a1, WHITE, 0.65), tint, 7),
    ringStart: mix(a1, WHITE, 0.25),
    ringEnd: mix(a2, WHITE, 0.1),
    ringTrack: mix(a1, DARK_BG, 0.82),
    burn: mix(a3, WHITE, 0.1),
    bgTop: mix(a1, DARK_BG, 0.9),
    bgBottom: mix(a2, DARK_BG, 0.93),
    motivationStart: mix(a1, DARK_CARD, 0.85),
    motivationEnd: mix(a2, DARK_CARD, 0.88),
  };
}
