import { StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';

import { Text } from './Text';

/** En række små tal-felter (fx streak, forbrændt, vand, minutter) – hurtigt overblik uden tekst. */
export function StatChips({ items }: { items: { value: string; label: string; color?: string }[] }) {
  return (
    <View style={styles.row}>
      {items.map((it) => (
        <View key={it.label} style={styles.chip} accessible accessibilityLabel={`${it.label}: ${it.value}`}>
          <Text style={styles.value} numberOfLines={1} adjustsFontSizeToFit>
            {it.value}
          </Text>
          <Text style={[styles.label, it.color ? { color: it.color } : null]} numberOfLines={1} adjustsFontSizeToFit>
            {it.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8, alignSelf: 'stretch' },
  chip: { flex: 1, backgroundColor: colors.lavender, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 4, alignItems: 'center' },
  value: { fontSize: 17, fontWeight: '700', color: colors.text },
  label: { fontSize: 12, color: colors.textMuted },
});
