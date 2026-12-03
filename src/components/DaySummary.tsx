import { StyleSheet, Text, View } from 'react-native';

import { colors, spacing } from '@/constants/theme';
import type { DetailLevel } from '@/context/DetailLevelContext';
import { da } from '@/i18n/da';
import { formatNumber } from '@/lib/format';

interface Props {
  targetKcal: number;
  totals: { kcal: number; proteinG: number; carbsG: number; fatG: number };
  detailLevel: DetailLevel;
}

const t = da.plan;

/** Dagens total for de valgte retter sammenlignet med målet. */
export function DaySummary({ targetKcal, totals, detailLevel }: Props) {
  const ratio = Math.min(totals.kcal / targetKcal, 1.2);
  const diff = totals.kcal - targetKcal;
  const onTrack = Math.abs(diff) <= targetKcal * 0.07;

  return (
    <View style={styles.card} accessible accessibilityLabel={t.summaryA11y(totals.kcal, targetKcal)}>
      <Text style={styles.label}>{t.todayTotal}</Text>
      <Text style={styles.total}>
        {formatNumber(totals.kcal)} <Text style={styles.target}>/ {formatNumber(targetKcal)} kcal</Text>
      </Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${(ratio / 1.2) * 100}%` }, !onTrack && styles.fillOff]} />
      </View>
      <Text style={styles.status}>{onTrack ? t.onTrack : diff > 0 ? t.over(diff) : t.under(-diff)}</Text>
      {detailLevel !== 'simple' && (
        <Text style={styles.macros}>{t.macros(totals.proteinG, totals.carbsG, totals.fatG)}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.text,
    borderRadius: 20,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  label: { fontSize: 15, color: '#D6DAD3' },
  total: { fontSize: 32, fontWeight: '700', color: '#FFFFFF' },
  target: { fontSize: 17, fontWeight: '400', color: '#D6DAD3' },
  track: { height: 10, borderRadius: 5, backgroundColor: '#3A4046', overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5, backgroundColor: '#8CC3A6' },
  fillOff: { backgroundColor: '#F0A36B' },
  status: { fontSize: 15, color: '#FFFFFF' },
  macros: { fontSize: 14, color: '#D6DAD3' },
});
