import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';

/** Stor, tydelig genvej til at optage en tur med GPS. */
export function RecordCard() {
  return (
    <Link href="/record" asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={tr.gps.recordButton} style={styles.card}>
        <View style={styles.icon}>
          <Text style={styles.iconText}>{'▶\uFE0E'}</Text>
        </View>
        <View style={styles.flex}>
          <Text style={styles.title}>{tr.gps.recordButton}</Text>
          <Text style={styles.hint}>{tr.gps.recordHint}</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md, minHeight: 72 },
  icon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  iconText: { fontSize: 18, color: '#FFFFFF' },
  flex: { flex: 1, gap: 2 },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  hint: { fontSize: 13, lineHeight: 18, color: colors.textMuted },
  chevron: { fontSize: 26, fontWeight: '600', color: colors.accentDark },
});
