import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useMealPlan } from '@/context/MealPlanContext';
import { useMealEating } from '@/hooks/useMealEating';
import { useMealName } from '@/hooks/useMealName';
import { tr } from '@/i18n';
import { formatNumber } from '@/lib/format';

/**
 * "Hvilket måltid var det?": når brugeren har registreret mad i "Spist i dag", som ikke er fra planen,
 * kobles den til et måltid i planen (eller "Ekstra"). Så viser planen, hvad der faktisk blev spist.
 */
export function MealLinkPrompt() {
  const t = tr.mealLink;
  const { plan } = useMealPlan();
  const { unlinked, suggest, link, isEaten } = useMealEating();
  const mealName = useMealName();
  if (!plan || unlinked.length === 0) return null;

  const entry = unlinked[0];
  const suggested = suggest(entry);
  const open = plan.meals.map((_, i) => i).filter((i) => !isEaten(i));
  // Det bedste gæt først.
  const order = suggested === null ? open : [suggested, ...open.filter((i) => i !== suggested)];

  const chip = (label: string, onPress: () => void, highlight: boolean) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      style={[styles.chip, highlight && styles.chipOn]}
    >
      <Text style={[styles.chipText, highlight && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  );

  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={styles.head}>
        <Icon name="swap" size={18} />
        <Text style={styles.text}>{t.question(entry.name, formatNumber(entry.kcal))}</Text>
      </View>
      <View style={styles.chips}>
        {order.map((i) => chip(mealName(plan.meals[i].slot, i, plan.meals[i].title), () => link(entry.id, i), i === suggested))}
        {chip(t.extra, () => link(entry.id, null), false)}
      </View>
      {unlinked.length > 1 && <Text style={styles.more}>{t.more(unlinked.length - 1)}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  text: { flex: 1, fontSize: 15, lineHeight: 21, fontWeight: '600', color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 14, backgroundColor: colors.card, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.accent },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextOn: { color: '#FFFFFF' },
  more: { fontSize: 13, color: colors.textMuted },
});
