import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, MIN_TOUCH, spacing } from '@/constants/theme';
import type { DetailLevel } from '@/context/DetailLevelContext';
import { da } from '@/i18n/da';
import { formatNumber } from '@/lib/format';
import type { Meal } from '@/lib/meal-plan/types';

interface Props {
  meal: Meal;
  selectedIndex: number;
  onSelect: (optionIndex: number) => void;
  detailLevel: DetailLevel;
}

const t = da.plan;

/** Ét måltid med dets 3 valgmuligheder som kort (US-11). */
export function MealCard({ meal, selectedIndex, onSelect, detailLevel }: Props) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>{t.slots[meal.slot]}</Text>
        {meal.time && <Text style={styles.time}>{meal.time}</Text>}
      </View>
      <Text style={styles.subtitle}>{t.chooseOne(meal.options.length)}</Text>

      <View style={styles.options} accessibilityRole="radiogroup">
        {meal.options.map((option, i) => {
          const selected = i === selectedIndex;
          return (
            <Pressable
              key={option.name}
              onPress={() => onSelect(i)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.option, selected && styles.optionSelected]}
            >
              <View style={styles.optionTop}>
                <Text style={styles.optionName}>{option.name}</Text>
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected && <View style={styles.radioDot} />}
                </View>
              </View>
              <Text style={styles.kcal}>ca. {formatNumber(option.kcal)} kcal</Text>

              {detailLevel !== 'simple' && (
                <Text style={styles.macros}>
                  {t.macros(option.proteinG, option.carbsG, option.fatG)}
                </Text>
              )}

              {detailLevel === 'detailed' && option.ingredients.length > 0 && (
                <View style={styles.ingredients}>
                  {option.ingredients.map((ing) => (
                    <Text key={ing} style={styles.ingredient}>
                      • {ing}
                    </Text>
                  ))}
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  time: { fontSize: 15, color: colors.textMuted },
  subtitle: { fontSize: 14, color: colors.textMuted },
  options: { gap: spacing.sm },
  option: {
    minHeight: MIN_TOUCH,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: spacing.md,
    gap: 4,
  },
  optionSelected: { borderColor: colors.accent, borderWidth: 2, backgroundColor: colors.accentTint },
  optionTop: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing.sm },
  optionName: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  radio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#9AA09A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioSelected: { borderColor: colors.accent },
  radioDot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent },
  kcal: { fontSize: 15, color: colors.textMuted },
  macros: { fontSize: 14, color: colors.textMuted },
  ingredients: { marginTop: 4, gap: 2 },
  ingredient: { fontSize: 14, color: colors.text },
});
