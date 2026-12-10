import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { getLanguageChoice, LANGUAGE_NAMES, LANGUAGES, setLanguageChoice, tr, type LanguageChoice } from '@/i18n';
import { restartApp } from '@/lib/restart';

const label = (o: LanguageChoice) => (o === 'auto' ? tr.language.auto : LANGUAGE_NAMES[o]);

/**
 * Vælg sprog i en rulleliste: "Følg telefonen" eller et bestemt sprog.
 * Skifter med det samme. Til eller fra højre-mod-venstre (fx arabisk) genstarter appen selv.
 */
export function LanguagePicker() {
  const [choice, setChoice] = useState<LanguageChoice>(getLanguageChoice());
  const [open, setOpen] = useState(false);
  const options: LanguageChoice[] = ['auto', ...LANGUAGES];

  const choose = (next: LanguageChoice) => {
    setOpen(false);
    if (next === choice) return;
    setChoice(next);
    const needsRestart = setLanguageChoice(next);
    if (needsRestart) restartApp('profile').catch(() => undefined);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{tr.language.title}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${tr.language.title}: ${label(choice)}`}
        style={styles.field}
      >
        <Text style={styles.fieldText}>{label(choice)}</Text>
        <Text style={styles.chevron}>⌄</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel={tr.language.ok}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>{tr.language.title}</Text>
            <ScrollView>
              {options.map((o) => {
                const selected = o === choice;
                return (
                  <Pressable
                    key={o}
                    onPress={() => choose(o)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={StyleSheet.flatten([styles.option, selected && styles.optionSelected])}
                  >
                    <Text style={[styles.optionText, selected && styles.optionTextSelected]}>{label(o)}</Text>
                    {selected && <Icon name="check" size={18} color={colors.accent} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 16, fontWeight: '700' },
  field: {
    minHeight: MIN_TOUCH + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.bgMid,
  },
  fieldText: { fontSize: 15, fontWeight: '600', color: colors.text },
  chevron: { fontSize: 18, color: colors.textMuted, marginTop: -6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: spacing.lg },
  sheet: { maxHeight: '75%', backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  sheetTitle: { fontSize: 17, fontWeight: '700', paddingHorizontal: 4 },
  option: {
    minHeight: MIN_TOUCH + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderRadius: radius.sm,
  },
  optionSelected: { backgroundColor: colors.accentTint },
  optionText: { fontSize: 16, color: colors.text },
  optionTextSelected: { fontWeight: '700' },
});
