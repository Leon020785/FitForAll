import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { changeWater, getWaterToday, useWater } from '@/hooks/useWater';
import { tr } from '@/i18n';
import { getNumberLocale } from '@/lib/format';
import { BOTTLE_ML, formatLiters, GLASS_ML } from '@/lib/water';
import { Icon } from '@/components/ui/Icon';
import { WaterBuddy } from '@/components/WaterBuddy';
import { waterMood } from '@/lib/water';

const BLUE = colors.water;

/** "Vand i dag": tryk for et glas eller en flaske, se hvor langt du er. */
export function WaterCard({ goalMl }: { goalMl: number }) {
  const t = tr.water;
  const ml = useWater();
  const [why, setWhy] = useState(false);
  // Hent forfra, når man kommer tilbage til skærmen (fx en ny dag).
  useFocusEffect(
    useCallback(() => {
      getWaterToday();
    }, []),
  );

  const locale = getNumberLocale();
  const progress = Math.min(1, ml / goalMl);
  const done = ml >= goalMl;

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.iconTitle}>
          <Icon name="water" size={18} />
          <Text style={styles.title} accessibilityRole="header">{t.title}</Text>
        </View>
        <Text style={styles.amount}>{t.amount(formatLiters(ml, locale), formatLiters(goalMl, locale))}</Text>
      </View>
      <View style={styles.buddyRow}>
        <WaterBuddy progress={progress} />
        <Text style={styles.buddyText}>{t.mood[waterMood(progress)]}</Text>
      </View>
      <View
        style={styles.bar}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t.a11y(formatLiters(ml, locale), formatLiters(goalMl, locale))}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
      >
        <View style={[styles.fill, { width: `${progress * 100}%` }]} />
      </View>
      <Text style={styles.small}>{done ? t.done : t.left(formatLiters(goalMl - ml, locale))}</Text>

      <View style={styles.row}>
        <Pressable onPress={() => changeWater(GLASS_ML)} accessibilityRole="button" style={[styles.button, styles.primary]}>
          <Text style={[styles.buttonText, styles.primaryText]}>{t.glass}</Text>
        </Pressable>
        <Pressable onPress={() => changeWater(BOTTLE_ML)} accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>{t.bottle}</Text>
        </Pressable>
        {ml > 0 && (
          <Pressable
            onPress={() => changeWater(-GLASS_ML)}
            accessibilityRole="button"
            accessibilityLabel={t.undoA11y}
            style={[styles.button, styles.undo]}
          >
            <Text style={styles.buttonText}>−</Text>
          </Pressable>
        )}
      </View>

      <Pressable onPress={() => setWhy((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: why }} style={styles.whyButton}>
        <Text style={styles.whyLink}>{why ? t.whyHide : t.why}</Text>
      </Pressable>
      {why && (
        <View style={styles.whyBox}>
          {t.whyPoints.map((p) => (
            <Text key={p} style={styles.whyText}>
              • {p}
            </Text>
          ))}
          <Text style={styles.small}>{t.source}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  title: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  amount: { fontSize: 15, fontWeight: '700', color: BLUE },
  bar: { height: 12, borderRadius: 6, backgroundColor: colors.waterTrack, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: 6, backgroundColor: BLUE },
  small: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  button: {
    minHeight: MIN_TOUCH,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.waterTrack,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primary: { backgroundColor: BLUE },
  undo: { minWidth: MIN_TOUCH },
  buttonText: { fontSize: 14, fontWeight: '600', color: colors.waterText },
  primaryText: { color: '#FFFFFF' },
  whyButton: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  whyLink: { fontSize: 13, fontWeight: '600', color: colors.accentDark },
  whyBox: { backgroundColor: colors.waterBox, borderRadius: radius.sm, padding: spacing.sm, gap: 4 },
  whyText: { fontSize: 13, lineHeight: 19, color: colors.text },
  buddyRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  buddyText: { flex: 1, fontSize: 14, lineHeight: 20, color: colors.text },
  iconTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
