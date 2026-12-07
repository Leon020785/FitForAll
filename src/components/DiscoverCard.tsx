import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { markFeatureUsed, setDiscoverHidden, useDiscover } from '@/hooks/useDiscover';
import { tr } from '@/i18n';
import { pendingFeatures, type FeatureContext, type FeatureId } from '@/lib/discover';
import { Icon } from '@/components/ui/Icon';

/** Hvor "Prøv det" fører hen. */
export const FEATURE_HREF: Record<FeatureId, Href> = {
  gps: '/record',
  machine: '/machine',
  shopping: '/shopping',
  vitamins: '/vitamins',
  history: { pathname: '/training', params: { view: 'history' } },
  stretch: '/stretch',
  photos: { pathname: '/photos', params: { owner: 'mine' } },
  eatingTimes: '/profile',
  sport: '/profile',
  trainer: '/coaching',
  import: '/import',
  privacy: '/privacy',
};

/** Åbn en funktion og husk, at brugeren har prøvet den. */
export function openFeature(id: FeatureId) {
  markFeatureUsed(id);
  router.push(FEATURE_HREF[id]);
}

/** "Opdag appen" på I dag: én funktion ad gangen, som brugeren ikke har prøvet endnu. */
export function DiscoverCard({ minor, hasAi, hasMealPlan }: FeatureContext) {
  const t = tr.discover;
  const { loaded, done, hidden } = useDiscover();
  const { sports, eatingTimes } = useProfile();
  const [index, setIndex] = useState(0);

  const list = useMemo(() => {
    // Det, brugeren allerede har sat op, tæller som prøvet.
    const already = [...done, ...(sports.length > 0 ? ['sport'] : []), ...(eatingTimes ? ['eatingTimes'] : [])];
    return pendingFeatures(already, { minor, hasAi, hasMealPlan });
  }, [done, sports, eatingTimes, minor, hasAi, hasMealPlan]);

  if (!loaded || hidden || list.length === 0) return null;
  const id = list[index % list.length];
  const item = t.items[id];

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.iconTitle}>
          <Icon name="compass" size={18} />
          <Text style={styles.eyebrow}>{t.eyebrow}</Text>
        </View>
        <Pressable
          onPress={() => setDiscoverHidden(true)}
          accessibilityRole="button"
          accessibilityLabel={t.close}
          hitSlop={8}
          style={styles.close}
        >
          <Icon name="close" size={18} color={colors.textMuted} />
        </Pressable>
      </View>
      <Text style={styles.title} accessibilityRole="header">
        {item.title}
      </Text>
      <Text style={styles.text}>{item.text}</Text>
      <View style={styles.row}>
        <Pressable onPress={() => openFeature(id)} accessibilityRole="button" style={[styles.button, styles.primary]}>
          <Text style={[styles.buttonText, styles.primaryText]}>{t.tryIt}</Text>
        </Pressable>
        {list.length > 1 && (
          <Pressable onPress={() => setIndex((i) => (i + 1) % list.length)} accessibilityRole="button" style={styles.button}>
            <Text style={styles.buttonText}>{t.next}</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  head: { flexDirection: 'row', alignItems: 'center' },
  eyebrow: { flex: 1, fontSize: 12, fontWeight: '700', letterSpacing: 0.4, color: colors.accentDark },
  close: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: 4 },
  button: { minHeight: MIN_TOUCH, paddingHorizontal: 16, borderRadius: 14, backgroundColor: colors.card, justifyContent: 'center' },
  primary: { backgroundColor: colors.accent },
  buttonText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  primaryText: { color: '#FFFFFF' },
  iconTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
});
