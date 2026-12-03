import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Pill } from '@/components/ui/Pill';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import type { DetailLevel } from '@/context/DetailLevelContext';
import { da } from '@/i18n/da';
import { formatNumber } from '@/lib/format';
import type { Meal } from '@/lib/meal-plan/types';

interface Props {
  meal: Meal;
  color: string;
  selectedIndex: number;
  onSelect: (optionIndex: number) => void;
  detailLevel: DetailLevel;
}

const t = da.plan;

/**
 * Ét måltid som pastelkort (US-11): den valgte ret står stort,
 * "Skift ret" folder de andre valg ud.
 */
export function MealCard({ meal, color, selectedIndex, onSelect, detailLevel }: Props) {
  const [open, setOpen] = useState(false);
  // Enkel: mængderne er skjult bag en knap. Mellem/Detaljeret: altid synlige.
  const [showAmounts, setShowAmounts] = useState(false);
  const amountsVisible = detailLevel !== 'simple' || showAmounts;
  const chosen = meal.options[selectedIndex] ?? meal.options[0];

  return (
    <View style={[styles.card, { backgroundColor: color }]}>
      <View style={styles.top}>
        <Text style={styles.slot}>{t.slots[meal.slot]}</Text>
        <Text style={styles.count}>
          {selectedIndex + 1} / {meal.options.length}
        </Text>
      </View>

      <Text style={styles.name}>{chosen.name}</Text>

      <View style={styles.pills}>
        {meal.time && <Pill label={meal.time} />}
        <Pill label={`${formatNumber(chosen.kcal)} kcal`} />
        {detailLevel !== 'simple' && <Pill label={`Protein ${chosen.proteinG} g`} />}
        {detailLevel === 'detailed' && <Pill label={`K ${chosen.carbsG} g · F ${chosen.fatG} g`} />}
      </View>

      {detailLevel === 'simple' && chosen.ingredients.length > 0 && (
        <Pressable
          onPress={() => setShowAmounts((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showAmounts }}
          style={styles.swap}
        >
          <Text style={styles.swapText}>{showAmounts ? t.hideAmounts : t.showAmounts}</Text>
        </Pressable>
      )}

      {amountsVisible && chosen.ingredients.length > 0 && (
        <View style={styles.ingredients}>
          {chosen.ingredients.map((ing) => (
            <Text key={ing} style={styles.ingredient}>
              • {ing}
            </Text>
          ))}
        </View>
      )}

      {meal.options.length > 1 && (
        <Pressable
          onPress={() => setOpen((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          style={styles.swap}
        >
          <Text style={styles.swapText}>{open ? t.closeSwap : t.swap}</Text>
        </Pressable>
      )}

      {open && (
        <View style={styles.options} accessibilityRole="radiogroup">
          {meal.options.map((option, i) => {
            const selected = i === selectedIndex;
            return (
              <Pressable
                key={option.name}
                onPress={() => {
                  onSelect(i);
                  setOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                style={StyleSheet.flatten([styles.option, selected && styles.optionSelected])}
              >
                <Text style={styles.optionName}>{option.name}</Text>
                <Text style={styles.optionKcal}>{formatNumber(option.kcal)} kcal</Text>
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, padding: 18, gap: spacing.sm },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  slot: { fontSize: 13, color: colors.textMuted },
  count: { fontSize: 12, fontWeight: '600', color: colors.textMuted },
  name: { fontSize: 20, fontWeight: '700', lineHeight: 26 },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  ingredients: { gap: 2 },
  ingredient: { fontSize: 14 },
  swap: {
    alignSelf: 'flex-start',
    minHeight: MIN_TOUCH,
    paddingHorizontal: 14,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.ink,
    justifyContent: 'center',
  },
  swapText: { fontSize: 13, fontWeight: '600' },
  options: { gap: 6 },
  option: {
    minHeight: MIN_TOUCH + 8,
    borderRadius: radius.sm,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  optionSelected: { borderWidth: 2, borderColor: colors.ink },
  optionName: { flex: 1, fontSize: 15, fontWeight: '600' },
  optionKcal: { fontSize: 13, color: colors.textMuted },
});
