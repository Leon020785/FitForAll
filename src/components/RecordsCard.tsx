import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useRecords } from '@/hooks/useRecords';
import { tr } from '@/i18n';
import type { PersonalRecord } from '@/lib/gps/records';
import { formatDuration } from '@/lib/gps/track';
import { formatNumber, getNumberLocale } from '@/lib/format';
import { Icon } from '@/components/ui/Icon';

/** "8:12", "12,40 km" eller "85 m" – rekordens værdi i en læsbar form. */
export function formatRecord(r: PersonalRecord): string {
  if (r.unit === 'seconds') return formatDuration(r.value);
  if (r.key === 'mostClimb') return `${formatNumber(Math.round(r.value))} m`;
  const km = new Intl.NumberFormat(getNumberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(r.value / 1000);
  return `${km} ${tr.gps.km}`;
}

/** "Dine rekorder" på Træning. Vises først, når der er mindst én rekord. Tryk åbner turen. */
export function RecordsCard() {
  const { records } = useRecords();
  if (records.length === 0) return null;
  return (
    <View style={styles.card}>
      <View style={styles.iconTitle}>
        <Icon name="trophy" size={18} />
        <Text style={styles.title} accessibilityRole="header">{tr.records.title}</Text>
      </View>
      {records.map((r) => (
        <Link key={r.key} href={{ pathname: '/activity', params: { id: r.activityId } }} asChild>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`${tr.records.names[r.key]}: ${formatRecord(r)}, ${r.date}`}
            style={styles.row}
          >
            <Text style={styles.name}>{tr.records.names[r.key]}</Text>
            <Text style={styles.value}>{formatRecord(r)}</Text>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 2, borderWidth: 2, borderColor: colors.gold },
  title: { fontSize: 16, fontWeight: '700', color: colors.text, marginBottom: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH },
  name: { flex: 1, fontSize: 14, color: colors.text },
  value: { fontSize: 16, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  chevron: { fontSize: 20, color: colors.textMuted },
  iconTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
});
