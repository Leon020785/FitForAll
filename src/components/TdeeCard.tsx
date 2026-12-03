import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';

import { colors, MIN_TOUCH, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { da } from '@/i18n/da';
import { ACTIVITY_FACTORS, calculateBmr, calculateTdee, type ActivityLevel, type BodyInput } from '@/lib/energy';
import { formatNumber, roundKcal } from '@/lib/format';

interface Props {
  body: BodyInput;
  activity: ActivityLevel;
}

/**
 * Viser ligevægtsindtaget i enkle ord (US-05).
 * Detaljeniveau (US-08):
 *   Enkel      – kun tallet og forklaringen
 *   Mellem     – beregningen bag et tryk (progressive disclosure)
 *   Detaljeret – beregningen vises altid
 */
export function TdeeCard({ body, activity }: Props) {
  const [expanded, setExpanded] = useState(false);
  const { level } = useDetailLevel();
  const t = da.tdee;
  const showCalculation = level === 'detailed' || (level === 'medium' && expanded);

  const tdee = formatNumber(roundKcal(calculateTdee(body, activity)));
  const bmr = formatNumber(roundKcal(calculateBmr(body)));
  const factor = formatNumber(ACTIVITY_FACTORS[activity]);

  return (
    <View style={styles.card}>
      <Text style={styles.label}>{t.label}</Text>

      <View style={styles.numberRow} accessible accessibilityLabel={`ca. ${tdee} ${t.unit}`}>
        <Text style={styles.number}>ca. {tdee}</Text>
        <Text style={styles.unit}>{t.unit}</Text>
      </View>

      <Text style={styles.body}>{t.explanation}</Text>

      {level === 'medium' && (
        <Pressable
          onPress={() => setExpanded((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: showCalculation }}
          style={styles.toggle}
        >
          <Text style={styles.toggleText}>
            {showCalculation ? t.hideCalculation : t.showCalculation}
          </Text>
        </Pressable>
      )}

      {showCalculation && (
        <View style={styles.calculation}>
          <Text style={styles.body}>{t.restLine(bmr)}</Text>
          <Text style={styles.body}>{t.activityLine(factor)}</Text>
          <Text style={styles.note}>{t.estimateNote}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 20,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  label: { fontSize: 15, fontWeight: '500', color: colors.textMuted },
  numberRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', gap: spacing.sm },
  number: { fontSize: 40, fontWeight: '700', color: colors.accent },
  unit: { fontSize: 17, color: colors.textMuted },
  body: { fontSize: 16, lineHeight: 23, color: colors.text },
  toggle: {
    minHeight: MIN_TOUCH,
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: spacing.xs,
  },
  toggleText: { fontSize: 15, fontWeight: '600', color: colors.accent },
  calculation: { gap: spacing.sm },
  note: { fontSize: 14, color: colors.textMuted },
});
