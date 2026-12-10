import {
  COLOR_THEMES,
  contrast,
  DARK_CARD,
  energyForAge,
  ENERGY_LEVELS,
  mix,
  parseColorTheme,
  parseEnergyChoice,
  resolveEnergy,
  themeTokens,
} from './color-themes';

describe('color-themes', () => {
  it('mix blander farver', () => {
    expect(mix('#000000', '#FFFFFF', 0)).toBe('#000000');
    expect(mix('#000000', '#FFFFFF', 1)).toBe('#FFFFFF');
    expect(mix('#000000', '#FFFFFF', 0.5)).toBe('#808080');
  });

  it('ukendte værdier giver standard', () => {
    expect(parseColorTheme(null)).toBe('blue');
    expect(parseColorTheme('lilla')).toBe('blue');
    expect(parseColorTheme('rose')).toBe('rose');
    expect(parseEnergyChoice(undefined)).toBe('auto');
    expect(parseEnergyChoice('vivid')).toBe('vivid');
  });

  it('60+ får rolige farver ved auto', () => {
    expect(energyForAge(59)).toBe('standard');
    expect(energyForAge(60)).toBe('calm');
    expect(energyForAge(null)).toBe('standard');
    expect(resolveEnergy('auto', 72)).toBe('calm');
    expect(resolveEnergy('vivid', 72)).toBe('vivid');
  });

  it.each(COLOR_THEMES.flatMap((t) => ENERGY_LEVELS.flatMap((e) => [[t, e, false], [t, e, true]] as const)))(
    '%s/%s mørk=%s: tekst kan læses',
    (theme, energy, dark) => {
      const k = themeTokens(theme, energy, dark);
      // Hvid tekst på knapper.
      expect(contrast(k.accent, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
      // Links/tekst i hovedfarven på kort.
      expect(contrast(k.accentDark, dark ? DARK_CARD : '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
      // Tekst på de tonede kort.
      expect(contrast(k.fgViolet, k.lavender)).toBeGreaterThanOrEqual(4.5);
    },
  );
});
