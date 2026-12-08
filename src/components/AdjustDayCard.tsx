import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useMealPlan } from '@/context/MealPlanContext';
import { useMealEating } from '@/hooks/useMealEating';
import { tr } from '@/i18n';
import { macrosOver, planTotals } from '@/lib/macro-check';
import type { MacroGrams } from '@/lib/macros';
import { Icon } from '@/components/ui/Icon';

/**
 * Under dagens cirkel: påmindelse, hvis man har spist mere protein, kulhydrat eller fedt
 * end hele dagens plan – og "Tilpas resten af dagen", når der er spist noget og mangler måltider.
 */
export function AdjustDayCard({ eaten, hasAi }: { eaten: MacroGrams; hasAi: boolean }) {
  const t = tr.adjustDay;
  const { plan, selected } = useMealPlan();
  const { isEaten } = useMealEating();
  if (!plan) return null;

  const eatenCount = plan.meals.filter((_, i) => isEaten(i)).length;
  const remaining = plan.meals.length - eatenCount;
  const over = macrosOver(eaten, planTotals(plan, selected));
  const canAdjust = remaining > 0 && (eatenCount > 0 || over.length > 0);
  if (over.length === 0 && !canAdjust) return null;

  const button = canAdjust ? (
    hasAi ? (
      <Link href={{ pathname: '/coach', params: { mode: 'plan', adjust: '1', q: t.ask } }} asChild>
        <Pressable accessibilityRole="button" accessibilityHint={t.buttonHint} style={styles.button}>
          <Text style={styles.buttonText}>{t.button}</Text>
        </Pressable>
      </Link>
    ) : (
      <Text style={styles.small}>{t.noAi}</Text>
    )
  ) : null;

  if (over.length === 0) {
    // Ingen advarsel: kun en diskret knap efter første måltid.
    return hasAi ? <View style={styles.plain}>{button}</View> : null;
  }

  return (
    <View style={styles.card} accessibilityLiveRegion="polite">
      <View style={styles.iconTitle}>
        <Icon name="warning" size={18} />
        <Text style={styles.title} accessibilityRole="header">{t.overTitle}</Text>
      </View>
      {over.map((o) => (
        <Text key={o.macro} style={styles.text}>
          {t.over(tr.macros.names[o.macro], o.eatenG, o.planG)}
        </Text>
      ))}
      <Text style={styles.small}>{t.overHint}</Text>
      {button}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.cream, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  plain: { gap: 6 },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, lineHeight: 20, color: colors.text },
  small: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
  button: {
    minHeight: MIN_TOUCH,
    borderRadius: 14,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    marginTop: 4,
  },
  buttonText: { fontSize: 15, fontWeight: '600', color: colors.accentDark },
  iconTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
});
