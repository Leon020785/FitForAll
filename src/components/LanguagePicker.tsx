import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { getLanguageChoice, LANGUAGES, setLanguageChoice, tr, type LanguageChoice } from '@/i18n';

/** Vælg sprog: "Følg telefonen" eller et bestemt sprog. Skifter med det samme. */
export function LanguagePicker() {
  const [choice, setChoice] = useState<LanguageChoice>(getLanguageChoice());
  const options: LanguageChoice[] = ['auto', ...LANGUAGES];

  const choose = (next: LanguageChoice) => {
    setChoice(next);
    const needsRestart = setLanguageChoice(next);
    // Højre-mod-venstre (arabisk) kræver, at appen startes igen.
    if (needsRestart) Alert.alert(tr.language.restartTitle, tr.language.restartText, [{ text: tr.language.ok }]);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{tr.language.title}</Text>
      <View style={styles.row} accessibilityRole="radiogroup">
        {options.map((o) => {
          const selected = o === choice;
          return (
            <Pressable
              key={o}
              onPress={() => choose(o)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={StyleSheet.flatten([styles.chip, selected && styles.chipSelected])}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {o === 'auto' ? tr.language.auto : tr.language.names[o]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 16, fontWeight: '700' },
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
});
