import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { tr } from '@/i18n';
import { MAX_SPORTS, SPORTS, toggleSport } from '@/lib/sports';

/**
 * Vælg op til 3 sportsgrene. Coachen tilpasser planer og råd til dem.
 * Pakket ind: man ser sine valgte sportsgrene, og listen med alle åbnes ved tryk.
 */
export function SportPicker() {
  const { sports, setSports } = useProfile();
  const [open, setOpen] = useState(false);
  const t = tr.sports;
  const full = sports.length >= MAX_SPORTS;
  const summary = sports.length > 0 ? sports.map((s) => t.names[s]).join(', ') : t.pickButton;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{t.title}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${t.title}: ${summary}`}
        style={styles.field}
      >
        <Text style={[styles.fieldText, sports.length === 0 && styles.placeholder]} numberOfLines={2}>
          {summary}
        </Text>
        <Text style={styles.chevron}>⌄</Text>
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityRole="button" accessibilityLabel={tr.ai.done}>
          <Pressable style={styles.sheet} onPress={() => undefined}>
            <Text style={styles.sheetTitle}>{t.title}</Text>
            <Text style={styles.hint}>{full ? t.max : t.hint}</Text>
            <ScrollView>
              {SPORTS.map((sport) => {
                const selected = sports.includes(sport);
                const disabled = !selected && full;
                return (
                  <Pressable
                    key={sport}
                    onPress={() => setSports(toggleSport(sports, sport))}
                    disabled={disabled}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: selected, disabled }}
                    style={StyleSheet.flatten([styles.option, selected && styles.optionOn, disabled && styles.optionDisabled])}
                  >
                    <Text style={[styles.optionText, selected && styles.optionTextOn]}>{t.names[sport]}</Text>
                    <View style={[styles.box, selected && styles.boxOn]}>
                      {selected && <Icon name="check" size={14} color="#FFFFFF" />}
                    </View>
                  </Pressable>
                );
              })}
            </ScrollView>
            <Button label={tr.ai.done} onPress={() => setOpen(false)} />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { fontSize: 16, fontWeight: '600', color: colors.text },
  hint: { fontSize: 13, color: colors.textMuted },
  field: {
    minHeight: MIN_TOUCH + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
    marginTop: 4,
  },
  fieldText: { flex: 1, fontSize: 15, fontWeight: '600', color: colors.text },
  placeholder: { color: colors.textMuted },
  chevron: { fontSize: 18, color: colors.textMuted, marginTop: -6 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', padding: spacing.lg },
  sheet: { maxHeight: '80%', backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  sheetTitle: { fontSize: 17, fontWeight: '700' },
  option: {
    minHeight: MIN_TOUCH + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    borderRadius: radius.sm,
  },
  optionOn: { backgroundColor: colors.accentTint },
  optionDisabled: { opacity: 0.45 },
  optionText: { fontSize: 16, color: colors.text },
  optionTextOn: { fontWeight: '700' },
  box: { width: 24, height: 24, borderRadius: 7, borderWidth: 2, borderColor: colors.borderStrong, alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
});
