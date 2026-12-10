import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { formatPace } from '@/lib/gps/track';
import { formatNumber } from '@/lib/format';
import type { Direction, ProgressRow } from '@/lib/share/progress';

const fmt = (row: ProgressRow, v: number) => (row.key === 'pace' ? formatPace(v) : formatNumber(Math.round(v * 10) / 10));

const ARROW: Record<Direction, string> = { better: '▲', worse: '▼', same: '•', neutral: '◆' };

/** "Udvikling": før → nu for hver ting, der findes i begge rapporter, med bedre/dårligere. */
export function ProgressCard({ rows, previousDate }: { rows: ProgressRow[] | null; previousDate: string | null }) {
  const t = tr.progress;
  return (
    <View style={styles.card}>
      <Text style={styles.title} accessibilityRole="header">
        {t.title}
      </Text>
      {!rows || !previousDate ? (
        <Text style={styles.small}>{t.needTwo}</Text>
      ) : (
        <>
          <Text style={styles.small}>{t.vs(previousDate)}</Text>
          {rows.map((r) => (
            <View
              key={r.key}
              style={styles.row}
              accessible
              accessibilityLabel={`${t.labels[r.key]}: ${fmt(r, r.before)} → ${fmt(r, r.after)}, ${t[r.direction]}`}
            >
              <View style={styles.flex}>
                <Text style={styles.label}>{t.labels[r.key]}</Text>
                {r.detail && <Text style={styles.small}>{t.bestLift(r.detail.exercise, formatNumber(r.detail.kg))}</Text>}
              </View>
              <Text style={styles.values}>
                {fmt(r, r.before)} → <Text style={styles.after}>{fmt(r, r.after)}</Text>
              </Text>
              <View style={StyleSheet.flatten([styles.pill, PILL[r.direction]])}>
                <Text style={styles.pillText}>
                  {ARROW[r.direction]} {t[r.direction]}
                </Text>
              </View>
            </View>
          ))}
        </>
      )}
    </View>
  );
}

const PILL = StyleSheet.create({
  better: { backgroundColor: colors.better },
  worse: { backgroundColor: colors.worse },
  same: { backgroundColor: colors.ringTrack },
  neutral: { backgroundColor: colors.sky },
});

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  small: { fontSize: 12, lineHeight: 17, color: colors.textMuted },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 4, borderTopWidth: 1, borderTopColor: colors.border },
  flex: { flex: 1, gap: 1 },
  label: { fontSize: 14, color: colors.text },
  values: { fontSize: 13, color: colors.textMuted, fontVariant: ['tabular-nums'] },
  after: { fontSize: 15, fontWeight: '700', color: colors.text },
  pill: { borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { fontSize: 11, fontWeight: '700', color: colors.text },
});
