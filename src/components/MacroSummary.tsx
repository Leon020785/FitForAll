import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, isDark, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { energyShares, gramsOf, MACROS, NNR_RANGE, type Macro, type MacroGrams } from '@/lib/macros';

/** Protein i appens lilla, så ringen og listerne har samme farver. */
export const MACRO_COLORS: Record<Macro, string> = { protein: colors.accent, carbs: '#E3A21A', fat: '#2E9E83' };

/** Protein, kulhydrat og fedt: gram, andel af energien og en kort forklaring. */
export function MacroSummary({ totals }: { totals: MacroGrams }) {
  const t = tr.macros;
  const shares = energyShares(totals);
  const [explain, setExplain] = useState(false);

  return (
    <View style={styles.wrap}>
      {MACROS.map((m) => {
        const share = shares?.[m] ?? 0;
        const [lo, hi] = NNR_RANGE[m];
        return (
          <View
            key={m}
            style={styles.row}
            accessible
            accessibilityLabel={`${t.names[m]}: ${formatNumber(Math.round(gramsOf(totals, m)))} g${shares ? `, ${t.share(share)}` : ''}`}
          >
            <View style={styles.rowHead}>
              <View style={[styles.dot, { backgroundColor: MACRO_COLORS[m] }]} />
              <Text style={styles.name}>{t.names[m]}</Text>
              <Text style={styles.grams}>{formatNumber(Math.round(gramsOf(totals, m)))} g</Text>
              {shares && <Text style={styles.share}>{share} %</Text>}
            </View>
            <View style={styles.bar}>
              {/* Det anbefalede område vises som et lyst felt bag stregen. */}
              <View style={[styles.range, { left: `${lo}%`, width: `${hi - lo}%` }]} />
              <View style={[styles.fill, { width: `${Math.min(100, share)}%`, backgroundColor: MACRO_COLORS[m] }]} />
            </View>
          </View>
        );
      })}
      <Text style={styles.small}>{shares ? t.rangeHint : t.empty}</Text>

      <Pressable onPress={() => setExplain((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: explain }} style={styles.link}>
        <Text style={styles.linkText}>{explain ? t.hide : t.what}</Text>
      </Pressable>
      {explain && (
        <View style={styles.explain}>
          <Text style={styles.explainText}>
            <Text style={styles.bold}>kcal: </Text>
            {t.kcal}
          </Text>
          {MACROS.map((m) => (
            <Text key={m} style={styles.explainText}>
              <Text style={[styles.bold, { color: MACRO_COLORS[m] }]}>{t.names[m]}: </Text>
              {t.explain[m]}
            </Text>
          ))}
          <Text style={styles.explainText}>
            <Text style={styles.bold}>%: </Text>
            {t.percent}
          </Text>
          <Text style={styles.small}>{t.source}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  row: { gap: 4 },
  rowHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  name: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text },
  grams: { fontSize: 14, fontWeight: '700', color: colors.text },
  share: { fontSize: 13, color: colors.textMuted, minWidth: 40, textAlign: 'right' },
  bar: { height: 8, borderRadius: 4, backgroundColor: colors.ringTrack, overflow: 'hidden' },
  range: { position: 'absolute', top: 0, bottom: 0, backgroundColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(21,25,28,0.10)' },
  fill: { height: '100%', borderRadius: 4 },
  small: { fontSize: 12, lineHeight: 17, color: colors.textMuted },
  link: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  explain: { backgroundColor: colors.background, borderRadius: radius.sm, padding: spacing.sm, gap: 6 },
  explainText: { fontSize: 13, lineHeight: 19, color: colors.text },
  bold: { fontWeight: '700' },
});
