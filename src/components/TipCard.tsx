import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { tipOfDay, type TipId } from '@/lib/tips';
import { Icon } from '@/components/ui/Icon';

/** "Bliv klogere": dagens tip ud fra brugerens mål og sport. Kan bladres og sendes videre til coachen. */
export function TipCard({ ids }: { ids: TipId[] }) {
  const t = tr.tips;
  const [index, setIndex] = useState(() => tipOfDay(ids));
  if (ids.length === 0) return null;
  const tip = t.items[ids[index % ids.length]];
  return (
    <View style={styles.card}>
      <View style={styles.iconTitle}>
        <Icon name="idea" size={18} />
        <Text style={styles.eyebrow}>{t.title}</Text>
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {tip.title}
      </Text>
      <Text style={styles.text}>{tip.text}</Text>
      <View style={styles.row}>
        <Link href={{ pathname: '/coach', params: { q: `${t.askText}${tip.title}` } }} asChild>
          <Pressable accessibilityRole="button" style={styles.button}>
            <View style={styles.chipRow}>
              <Icon name="chat" size={15} />
              <Text style={styles.buttonText}>{t.ask}</Text>
            </View>
          </Pressable>
        </Link>
        {ids.length > 1 && (
          <Pressable onPress={() => setIndex((i) => (i + 1) % ids.length)} accessibilityRole="button" style={styles.button}>
            <Text style={styles.buttonText}>{t.next}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.sky, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4, color: colors.accentDark },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: 4 },
  button: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.card, justifyContent: 'center' },
  buttonText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
});
