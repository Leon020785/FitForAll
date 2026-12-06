import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { useMonthUsage } from '@/hooks/useMonthUsage';
import { tr } from '@/i18n';
import { useMoney } from '@/hooks/useMoney';
import { formatNumber } from '@/lib/format';

/** "Hvad koster det?": ærlige prisskøn + brugerens rigtige forbrug denne måned. */
export function CostBox() {
  const t = tr.privacy;
  const usage = useMonthUsage();
  const money = useMoney();
  return (
    <View style={styles.box}>
      <Text style={styles.title} accessibilityRole="header">
        {t.costTitle}
      </Text>
      <Text style={styles.text}>{t.costText(`${money(0.01)}–${money(0.03)}`)}</Text>
      <Text style={styles.text}>{t.costExample(`${money(3)}–${money(7)}`, money(1))}</Text>
      <Text style={styles.small}>{t.costSubscription}</Text>

      <View style={styles.usage} accessible>
        <Text style={styles.usageTitle}>{t.usageTitle}</Text>
        {usage.replies === 0 ? (
          <Text style={styles.text}>{t.usageNone}</Text>
        ) : (
          <>
            <Text style={styles.usageValue}>{t.usageLine(usage.replies, money(usage.usd, true))}</Text>
            <Text style={styles.small}>
              {formatNumber(usage.input + usage.output)} tokens
            </Text>
            {usage.unpriced && <Text style={styles.small}>{t.usageUnknownPrice}</Text>}
          </>
        )}
        <Text style={styles.small}>{t.usageNote}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  small: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
  usage: { backgroundColor: colors.card, borderRadius: radius.sm, padding: spacing.md, gap: 4 },
  usageTitle: { fontSize: 13, fontWeight: '700', color: colors.accentDark },
  usageValue: { fontSize: 18, fontWeight: '700', color: colors.text },
});
