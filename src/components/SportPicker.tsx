import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { tr } from '@/i18n';
import { MAX_SPORTS, SPORTS, toggleSport } from '@/lib/sports';
import { Icon } from '@/components/ui/Icon';

/** Vælg op til 3 sportsgrene. Coachen tilpasser planer og råd til dem. */
export function SportPicker() {
  const { sports, setSports } = useProfile();
  const t = tr.sports;
  const full = sports.length >= MAX_SPORTS;
  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{t.title}</Text>
      <Text style={styles.hint}>{full ? t.max : t.hint}</Text>
      <View style={styles.chips}>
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
              style={[styles.chip, selected && styles.chipOn, disabled && styles.chipDisabled]}
            >
              <View style={styles.chipRow}>
                {selected && <Icon name="check" size={13} color="#FFFFFF" />}
                <Text style={[styles.chipText, selected && styles.chipTextOn]}>{t.names[sport]}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.xs },
  label: { fontSize: 16, fontWeight: '600', color: colors.text },
  hint: { fontSize: 13, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
  chip: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.card, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.accent },
  chipDisabled: { opacity: 0.45 },
  chipText: { fontSize: 14, fontWeight: '600' },
  chipTextOn: { color: '#FFFFFF' },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
