import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, saveThemeChoice, spacing, themeChoice, type ThemeChoice } from '@/constants/theme';
import { tr } from '@/i18n';
import { restartApp } from '@/lib/restart';

const OPTIONS: ThemeChoice[] = ['auto', 'light', 'dark'];

/** Vælg tema: følg telefonen, lyst eller mørkt. Skiftet slår igennem, når appen genstartes. */
export function ThemePicker() {
  const t = tr.theme;
  const [choice, setChoice] = useState<ThemeChoice>(themeChoice);
  const changed = choice !== themeChoice;

  const choose = (next: ThemeChoice) => {
    setChoice(next);
    saveThemeChoice(next);
  };

  const [failed, setFailed] = useState(false);
  const restart = () => {
    restartApp().then((ok) => setFailed(!ok));
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t.title}</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {OPTIONS.map((o) => {
          const selected = o === choice;
          return (
            <Pressable
              key={o}
              onPress={() => choose(o)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={StyleSheet.flatten([styles.chip, selected && styles.chipSelected])}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{t.options[o]}</Text>
            </Pressable>
          );
        })}
      </View>
      {changed && (
        <View style={styles.restart}>
          <Text style={styles.hint}>{t.restartText}</Text>
          <Button label={t.restartButton} variant="dark" onPress={restart} />
          {failed && <Text style={styles.hint}>{t.restartManual}</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 16, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: radius.sm, backgroundColor: colors.bgMid, justifyContent: 'center' },
  chipSelected: { backgroundColor: colors.accent },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextSelected: { color: '#FFFFFF' },
  restart: { gap: spacing.sm },
  hint: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
