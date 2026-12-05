/**
 * Designsystem v2 – lyst og blødt (inspireret af pastel-fitnessapps, ~80 %),
 * med FitForAll-grøn som hovedfarve og høj kontrast for alle aldre (NFK-08).
 */
export const colors = {
  // Baggrund: blød overgang lavendel → hvid → mint
  bgTop: '#EFE9FA',
  bgMid: '#F6F7FB',
  bgBottom: '#E4F3EE',
  background: '#F6F7FB',

  card: '#FFFFFF',
  border: '#E6E3EE',
  text: '#15191C',
  textMuted: '#4A5056',
  /** Mørk "valgt"-farve til piller og bundmenu. */
  ink: '#15191C',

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
} as const;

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
  shadowColor: '#503C8C',
  shadowOpacity: 0.08,
  shadowRadius: 16,
  shadowOffset: { width: 0, height: 8 },
  elevation: 3,
} as const;
