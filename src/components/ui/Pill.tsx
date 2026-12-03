import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/constants/theme';

import { Text } from './Text';

/** Lille hvid "pille" med info, fx "07:00" eller "420 kcal". */
export function Pill({ label, strong }: { label: string; strong?: boolean }) {
  return (
    <View style={styles.pill}>
      <Text style={[styles.text, strong && styles.strong]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 5 },
  text: { fontSize: 12, fontWeight: '500' },
  strong: { color: colors.accentDark, fontWeight: '600' },
});
