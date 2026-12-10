import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import {
  COLOR_THEMES,
  PALETTES,
  resolveEnergy,
  type ColorTheme,
  type EnergyChoice,
} from '@/constants/color-themes';
import {
  colorThemeChoice,
  colors,
  energyChoice,
  MIN_TOUCH,
  radius,
  saveColorTheme,
  spacing,
} from '@/constants/theme';
import { tr } from '@/i18n';
import { restartApp } from '@/lib/restart';

const ENERGY_OPTIONS: EnergyChoice[] = ['auto', 'calm', 'standard', 'vivid'];

/**
 * Vælg farvetema (6 paletter) og energi (rolig, standard, energisk).
 * 'Efter alder' giver rolige farver fra 60 år. Skiftet slår igennem, når appen genstartes.
 */
export function ColorThemePicker({ ageYears }: { ageYears: number | null }) {
  const t = tr.colorTheme;
  const [theme, setTheme] = useState<ColorTheme>(colorThemeChoice);
  const [energy, setEnergy] = useState<EnergyChoice>(energyChoice);
  const changed = theme !== colorThemeChoice || energy !== energyChoice;
  const shown = resolveEnergy(energy, ageYears);

  const choose = (nextTheme: ColorTheme, nextEnergy: EnergyChoice) => {
    setTheme(nextTheme);
    setEnergy(nextEnergy);
    saveColorTheme(nextTheme, nextEnergy);
  };

  const [failed, setFailed] = useState(false);
  const restart = () => {
    restartApp().then((ok) => setFailed(!ok));
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t.title}</Text>
      <View style={styles.grid} accessibilityRole="radiogroup">
        {COLOR_THEMES.map((id) => {
          const selected = id === theme;
          const [a1, a2, a3] = PALETTES[id][shown];
          return (
            <Pressable
              key={id}
              onPress={() => choose(id, energy)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={t.names[id]}
              style={StyleSheet.flatten([styles.swatch, selected && { borderColor: a1 }])}
            >
              <View style={styles.dots}>
                <View style={[styles.dotBig, { backgroundColor: a1 }]} />
                <View style={[styles.dot, { backgroundColor: a2 }]} />
                <View style={[styles.dot, { backgroundColor: a3 }]} />
              </View>
              <Text style={[styles.swatchText, selected && styles.swatchTextSelected]} numberOfLines={2}>
                {t.names[id]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.sub}>{t.energyTitle}</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {ENERGY_OPTIONS.map((o) => {
          const selected = o === energy;
          return (
            <Pressable
              key={o}
              onPress={() => choose(theme, o)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={StyleSheet.flatten([styles.chip, selected && styles.chipSelected])}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t.energy[o]}</Text>
            </Pressable>
          );
        })}
      </View>
      {energy === 'auto' && <Text style={styles.hint}>{t.autoHint}</Text>}

      {changed && (
        <View style={styles.restart}>
          <Text style={styles.hint}>{tr.theme.restartText}</Text>
          <Button label={tr.theme.restartButton} variant="dark" onPress={restart} />
          {failed && <Text style={styles.hint}>{tr.theme.restartManual}</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 16, fontWeight: '700' },
  sub: { fontSize: 14, fontWeight: '600', marginTop: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  swatch: {
    width: '31%',
    flexGrow: 1,
    minHeight: MIN_TOUCH + 20,
    borderRadius: radius.sm,
    borderWidth: 2,
    borderColor: 'transparent',
    backgroundColor: colors.bgMid,
    padding: spacing.sm,
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  dotBig: { width: 22, height: 22, borderRadius: 11 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  swatchText: { fontSize: 12, lineHeight: 16, fontWeight: '500', color: colors.textMuted, textAlign: 'center' },
  swatchTextSelected: { color: colors.text, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: MIN_TOUCH,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    backgroundColor: colors.bgMid,
    justifyContent: 'center',
  },
  chipSelected: { backgroundColor: colors.accent },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextSelected: { color: '#FFFFFF' },
  restart: { gap: spacing.sm },
  hint: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
