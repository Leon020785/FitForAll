import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';

import { colors, MIN_TOUCH, spacing } from '@/constants/theme';
import { useDetailLevel, type DetailLevel } from '@/context/DetailLevelContext';
import { tr } from '@/i18n';

const LEVELS: DetailLevel[] = ['simple', 'medium', 'detailed'];

/** Segmenteret vælger: Enkel / Mellem / Detaljeret. */
export function DetailLevelPicker() {
  const { level, setLevel } = useDetailLevel();
  const t = tr.detailLevel;

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{t.question}</Text>
      <View style={styles.segment} accessibilityRole="radiogroup">
        {LEVELS.map((option) => {
          const selected = option === level;
          return (
            <Pressable
              key={option}
              onPress={() => setLevel(option)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <Text style={[styles.text, selected && styles.textSelected]}>{t.levels[option]}</Text>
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
  segment: {
    flexDirection: 'row',
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  option: { flex: 1, minHeight: MIN_TOUCH, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  optionSelected: { backgroundColor: colors.accent },
  text: { fontSize: 15, color: colors.textMuted },
  textSelected: { fontWeight: '600', color: '#FFFFFF' },
});
