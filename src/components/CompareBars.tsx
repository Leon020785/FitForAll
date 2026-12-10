import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import type { Trend } from '@/lib/status/compare';

/** Grøn til "bedre end sidst" (samme grøn som fedt i makroerne). */
const GOOD = '#2E9E83';
/** "Sidst": dæmpet lilla, så "I dag" står tydeligst. */
const BEFORE = '#C9BFEA';

export interface CompareRow {
  label: string;
  /** Tal til søjlelængden (samme enhed for nu og før). */
  now: number;
  before: number;
  nowText: string;
  beforeText: string;
  /** Lavere er bedre (fx tempo i min/km): kortere søjle = bedre. */
  lowerIsBetter?: boolean;
  trend: Trend;
}

/** "Sidst" og "I dag" som to søjler pr. række – hurtigt at se uden at læse tal. */
export function CompareBars({ rows, compact = false }: { rows: CompareRow[]; compact?: boolean }) {
  const t = tr.compare;
  const best = rows.every((r) => r.trend !== 'lower') && rows.some((r) => r.trend === 'better');
  return (
    <View style={[styles.wrap, compact && styles.compact]}>
      {rows.map((r) => {
        const max = Math.max(r.now, r.before, 1);
        return (
          <View
            key={r.label}
            style={styles.row}
            accessible
            accessibilityLabel={`${r.label}: ${t.before} ${r.beforeText}, ${t.now} ${r.nowText}. ${t.trend[r.trend]}`}
          >
            <Text style={[styles.label, compact && styles.labelSmall]}>{r.label}</Text>
            <Bar label={t.before} share={r.before / max} text={r.beforeText} color={BEFORE} />
            <Bar
              label={t.now}
              share={r.now / max}
              text={r.nowText}
              color={r.trend === 'better' ? GOOD : r.trend === 'lower' ? colors.burn : colors.accent}
            />
          </View>
        );
      })}
      {!compact && (
        <View style={styles.verdict}>
          <Icon name={best ? 'trophy' : 'flame'} size={16} />
          <Text style={styles.verdictText}>{best ? t.praise : t.keepGoing}</Text>
        </View>
      )}
    </View>
  );
}

function Bar({ label, share, text, color }: { label: string; share: number; text: string; color: string }) {
  return (
    <View style={styles.barRow}>
      <Text style={styles.barLabel}>{label}</Text>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.max(4, Math.min(100, share * 100))}%`, backgroundColor: color }]} />
      </View>
      <Text style={styles.value}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.md },
  compact: { padding: 12, gap: 6, backgroundColor: 'rgba(255,255,255,0.7)' },
  row: { gap: 6 },
  label: { fontSize: 14, fontWeight: '700' },
  labelSmall: { fontSize: 12, color: colors.textMuted },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  barLabel: { width: 52, fontSize: 12, color: colors.textMuted, fontWeight: '600' },
  track: { flex: 1, height: 12, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.05)', overflow: 'hidden' },
  fill: { height: 12, borderRadius: 6 },
  value: { minWidth: 72, textAlign: 'right', fontSize: 13, fontWeight: '700' },
  verdict: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  verdictText: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.accentDark },
});
