import * as SecureStore from 'expo-secure-store';
import { Appearance } from 'react-native';

import {
  DARK_BG,
  DARK_CARD,
  parseColorTheme,
  parseEnergyChoice,
  themeTokens,
  type ColorTheme,
  type Energy,
  type EnergyChoice,
} from './color-themes';

/**
 * Designsystem v2 – lyst og blødt (inspireret af pastel-fitnessapps, ~80 %),
 * med FitForAll-grøn som hovedfarve og høj kontrast for alle aldre (NFK-08).
 */
const LIGHT = {
  // Baggrund: blød overgang lavendel → hvid → mint
  bgTop: '#EFE9FA',
  bgMid: '#F6F7FB',
  bgBottom: '#E4F3EE',
  background: '#F6F7FB',

  card: '#FFFFFF',
  border: '#E6E3EE',
  /** Kanter på felter, afkrydsningsbokse o.l. */
  borderStrong: '#C9CEC6',
  /** Tynde streger mellem rækker. */
  divider: '#DADFD6',
  text: '#15191C',
  textMuted: '#4A5056',
  /** Mørk "valgt"-farve til piller, bundmenu og mørke kort. */
  ink: '#15191C',
  /** Felter inde i mørke kort. */
  inkRaised: '#22282E',
  inkButton: '#2A3036',
  /** Lys tekst på mørke kort. */
  onInkMuted: '#C9CDD1',
  onInkFaint: '#9AA0A6',
  /** Vælgeren øverst i Kostplan o.l. */
  segment: '#E9EBF0',

  /** Knapper og valgte ting: blød violet (samme familie som kalorieringen). Hvid tekst ≈ 4,9:1. */
  accent: '#7B5BD6',
  /** Violet tekst/links på lys baggrund (≈ 6,9:1). */
  accentDark: '#5B47B8',
  accentTint: '#EFEAFB',
  /** FitForAll-grøn – kun til "Dine tal" i Profil. */
  green: '#1E7A4F',

  // Pastel-kort
  lavender: '#ECE7F8',
  mint: '#E3F2EE',
  rose: '#F8E8EC',
  sky: '#E5EEF8',
  cream: '#FFF4E0',

  // Tekst og ikoner på pastel-kort
  fgViolet: '#5B3FA0',
  fgGreen: '#155C3B',
  fgOrange: '#9A4A12',
  fgBlue: '#1E4F8A',
  fgRose: '#9A2F4B',
  fgGold: '#8A6100',
  /** "Gjort"/"godt" (grøn tekst). */
  success: '#1F7A64',
  /** Grøn flade med hvid tekst (fx valgte vitaminer). */
  successFill: '#2E9E83',
  /** Advarsel som tekst (over målet, undgå). */
  warn: '#9A3412',

  // Vand og søvn
  water: '#2F80C9',
  waterTrack: '#E3EFFA',
  waterText: '#1D5F9C',
  waterBox: '#F0F6FC',
  sleepBox: '#E8E9F7',
  healthBox: '#FDE8EE',
  better: '#DDF3E7',
  worse: '#FBE3E1',
  motivationStart: '#F1ECFC',
  motivationEnd: '#E6F4EF',

  // Kalorie-ringens farveovergang
  ringStart: '#A78BDA',
  ringEnd: '#4FB3A0',
  ringTrack: '#EEEAF5',
  /** Forbrænding ved træning (indre ring). */
  burn: '#F0A36B',
  burnTrack: '#FBEBDD',
  peach: '#FBEBDD',
  gold: '#F0C36B',

  error: '#B42318',
};

export type Palette = { [K in keyof typeof LIGHT]: string };

/** Mørkt tema: samme navne, farver valgt til mørk baggrund (tekst ≥ 4,5:1). */
const DARK: Palette = {
  bgTop: '#17141F',
  bgMid: '#121417',
  bgBottom: '#111A17',
  background: '#121417',

  card: '#1C2024',
  border: '#2C3137',
  borderStrong: '#4A5158',
  divider: '#2E343A',
  text: '#F2F3F5',
  textMuted: '#B4BAC1',
  ink: '#262B31',
  inkRaised: '#32383F',
  inkButton: '#3A4048',
  onInkMuted: '#C9CDD1',
  onInkFaint: '#A3A9AF',
  segment: '#23272D',

  accent: '#7B5BD6',
  accentDark: '#C3B3F5',
  accentTint: '#2A2440',
  green: '#6FD3A0',

  lavender: '#262139',
  mint: '#1A2B27',
  rose: '#33212A',
  sky: '#1C2633',
  cream: '#332B1C',

  fgViolet: '#CDBEF7',
  fgGreen: '#93DDBA',
  fgOrange: '#F5BC8E',
  fgBlue: '#A7C9F2',
  fgRose: '#F2AEC2',
  fgGold: '#EBCB73',
  success: '#7ED8B9',
  successFill: '#2E9E83',
  warn: '#F7B08A',

  water: '#5AA4E6',
  waterTrack: '#1E2A38',
  waterText: '#A7CDF2',
  waterBox: '#18222D',
  sleepBox: '#22233A',
  healthBox: '#3A1F28',
  better: '#173326',
  worse: '#3A1F1D',
  motivationStart: '#231E33',
  motivationEnd: '#1A2925',

  ringStart: '#A78BDA',
  ringEnd: '#4FB3A0',
  ringTrack: '#2A2733',
  burn: '#F0A36B',
  burnTrack: '#3A2C22',
  peach: '#33281F',
  gold: '#F0C36B',

  error: '#FF8A80',
};

export type ThemeChoice = 'auto' | 'light' | 'dark';
export const THEME_KEY = 'theme_v1';

function readThemeChoice(): ThemeChoice {
  try {
    const v = SecureStore.getItem(THEME_KEY);
    return v === 'light' || v === 'dark' ? v : 'auto';
  } catch {
    return 'auto';
  }
}

/** Det valgte tema. Læses én gang ved start: et skift slår igennem, når appen genstartes. */
export const themeChoice: ThemeChoice = readThemeChoice();

function systemDark(): boolean {
  try {
    return Appearance.getColorScheme() === 'dark';
  } catch {
    return false;
  }
}

export const isDark: boolean = themeChoice === 'dark' || (themeChoice === 'auto' && systemDark());

export const COLOR_THEME_KEY = 'color_theme_v1';
export const ENERGY_KEY = 'color_energy_v1';
/** Energi efter alder (rolig/standard). Gemmes, når profilens alder ændres, så den kan læses ved start. */
export const AGE_ENERGY_KEY = 'color_energy_age_v1';

function readKey(key: string): string | null {
  try {
    return SecureStore.getItem(key);
  } catch {
    return null;
  }
}

export const colorThemeChoice: ColorTheme = parseColorTheme(readKey(COLOR_THEME_KEY));
export const energyChoice: EnergyChoice = parseEnergyChoice(readKey(ENERGY_KEY));
const ageEnergy: Energy = readKey(AGE_ENERGY_KEY) === 'calm' ? 'calm' : 'standard';
export const activeEnergy: Energy = energyChoice === 'auto' ? ageEnergy : energyChoice;

const base: Palette = isDark ? { ...DARK, background: DARK_BG, bgMid: DARK_BG, card: DARK_CARD } : LIGHT;

/**
 * Designsystem: alle farver i appen. Vælges ved start (lyst eller mørkt tema + farvetema),
 * så StyleSheet.create øverst i filerne får de rigtige farver.
 */
export const colors: Palette = { ...base, ...themeTokens(colorThemeChoice, activeEnergy, isDark) };

/** Gemmer farvetema og energi til næste start. */
export function saveColorTheme(theme: ColorTheme, energy: EnergyChoice): void {
  try {
    SecureStore.setItem(COLOR_THEME_KEY, theme);
    SecureStore.setItem(ENERGY_KEY, energy);
  } catch {
    // Kan valget ikke gemmes, beholdes det nuværende.
  }
}

/** Gemmer energi efter alder, så 'auto' virker ved næste start. */
export function saveAgeEnergy(energy: Energy): void {
  try {
    if (SecureStore.getItem(AGE_ENERGY_KEY) !== energy) SecureStore.setItem(AGE_ENERGY_KEY, energy);
  } catch {
    // Ikke kritisk.
  }
}

/** Gemmer temaet til næste start. */
export function saveThemeChoice(choice: ThemeChoice): void {
  try {
    SecureStore.setItem(THEME_KEY, choice);
  } catch {
    // Kan valget ikke gemmes, beholdes det nuværende tema.
  }
}

/** Pastelfarver i fast rækkefølge, fx til måltidskort. */
export const pastels = [colors.lavender, colors.mint, colors.rose, colors.sky] as const;

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24 } as const;

export const radius = { sm: 14, md: 20, lg: 26, pill: 999 } as const;

/** Mindste trykflade i px (NFK-08). */
export const MIN_TOUCH = 44;

/** Plads i bunden, så indhold ikke gemmer sig bag den flydende bundmenu. */
export const TAB_BAR_SPACE = 120;

export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
} as const;

export const shadow = {
  shadowColor: isDark ? '#000000' : '#2A3550',
  shadowOpacity: isDark ? 0.3 : 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const;
