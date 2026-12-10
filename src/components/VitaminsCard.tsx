import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { toggleSupplement, useSupplements } from '@/hooks/useSupplements';
import { tr } from '@/i18n';
import { Icon } from '@/components/ui/Icon';

/** "Vitaminer i dag" på I dag: kryds af direkte. Tom liste: en knap til at lave den. */
export function VitaminsCard() {
  const t = tr.supplements;
  const { loaded, list, taken } = useSupplements();
  if (!loaded) return null;
  if (list.length === 0)
    return (
      <View style={styles.card}>
        <View style={styles.iconTitle}>
          <Icon name="pill" size={18} />
          <Text style={styles.title} accessibilityRole="header">{t.card}</Text>
        </View>
        <Text style={styles.text}>{t.emptyHome}</Text>
        <Link href="/vitamins" asChild>
          <Pressable accessibilityRole="button" style={styles.start}>
            <Text style={styles.startText}>+ {t.add}</Text>
          </Pressable>
        </Link>
      </View>
    );
  const done = list.filter((s) => taken.includes(s.id)).length;

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.iconTitle}>
          <Icon name="pill" size={18} />
          <Text style={styles.title} accessibilityRole="header">{t.card}</Text>
        </View>
        <Text style={styles.count}>{t.progress(done, list.length)}</Text>
      </View>
      <View style={styles.chips}>
        {list.map((s) => {
          const on = taken.includes(s.id);
          return (
            <Pressable
              key={s.id}
              onPress={() => toggleSupplement(s.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              accessibilityLabel={s.amount ? `${s.name}, ${s.amount}` : s.name}
              style={[styles.chip, on && styles.chipOn]}
            >
              <View style={styles.chipRow}>
                {on && <Icon name="check" size={13} color="#FFFFFF" />}
                <Text style={[styles.chipText, on && styles.chipTextOn]}>{s.name}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Link href="/vitamins" asChild>
        <Pressable accessibilityRole="button" style={styles.link}>
          <Text style={styles.linkText}>{t.open} ›</Text>
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  title: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  count: { fontSize: 13, color: colors.textMuted },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.successFill, borderColor: colors.successFill },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextOn: { color: '#FFFFFF' },
  text: { fontSize: 14, lineHeight: 20, color: colors.text },
  start: { minHeight: MIN_TOUCH, borderRadius: 14, borderWidth: 1, borderColor: colors.successFill, alignItems: 'center', justifyContent: 'center' },
  startText: { fontSize: 15, fontWeight: '600', color: colors.success },
  link: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  linkText: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
