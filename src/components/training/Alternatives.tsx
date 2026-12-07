import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import type { LibraryExercise } from '@/lib/exercises/library';

/** Liste over alternative øvelser til samme muskler. onPick = tryk på en række. */
export function Alternatives({
  list,
  actionLabel,
  onPick,
}: {
  list: LibraryExercise[];
  actionLabel: string;
  onPick: (alt: LibraryExercise) => void;
}) {
  const t = tr.alternatives;
  if (list.length === 0) return <Text style={styles.muted}>{t.none}</Text>;
  return (
    <View style={styles.wrap}>
      {list.map((a) => (
        <Pressable
          key={a.id}
          onPress={() => onPick(a)}
          accessibilityRole="button"
          accessibilityLabel={`${actionLabel}: ${a.name}, ${t.equipment[a.equipment as keyof typeof t.equipment] ?? a.equipment}`}
          style={styles.row}
        >
          <View style={styles.fill}>
            <Text style={styles.name}>{a.name}</Text>
            <Text style={styles.muted}>{t.equipment[a.equipment as keyof typeof t.equipment] ?? a.equipment}</Text>
          </View>
          <Text style={styles.action}>{actionLabel}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH, backgroundColor: colors.card, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 8 },
  fill: { flex: 1 },
  name: { fontSize: 14, fontWeight: '600', color: colors.text },
  muted: { fontSize: 12, color: colors.textMuted },
  action: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
});
