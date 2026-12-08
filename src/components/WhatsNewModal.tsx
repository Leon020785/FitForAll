import { LinearGradient } from 'expo-linear-gradient';
import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { closeNews, useWhatsNew } from '@/hooks/useWhatsNew';
import { tr } from '@/i18n';

/** "Nyt i FitForAll": en pop-up, der fanger øjet, når appen har fået noget nyt. */
export function WhatsNewModal() {
  const items = useWhatsNew();
  const [index, setIndex] = useState(0);
  const pop = useRef(new Animated.Value(0)).current;
  const t = tr.whatsNew;

  useEffect(() => {
    if (!items) return;
    setIndex(0);
    pop.setValue(0);
    Animated.spring(pop, { toValue: 1, friction: 7, tension: 60, useNativeDriver: true }).start();
  }, [items, pop]);

  if (!items || items.length === 0) return null;
  const item = items[Math.min(index, items.length - 1)];
  const text = t.items[item.id];
  const last = index >= items.length - 1;

  const tryIt = () => {
    closeNews();
    if (item.href) router.push(item.href as Href);
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={closeNews} statusBarTranslucent>
      <View style={styles.backdrop}>
        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.card,
            { opacity: pop, transform: [{ scale: pop.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] },
          ]}
        >
          <LinearGradient colors={[colors.ringStart, colors.accent, colors.ringEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.hero}>
            <View style={styles.badge}>
              <Icon name="sparkles" size={13} color="#FFFFFF" />
              <Text style={styles.badgeText}>{t.eyebrow}</Text>
            </View>
            <View style={styles.iconCircle}>
              <Icon name={item.icon} size={40} color={colors.accentDark} />
            </View>
          </LinearGradient>

          <View style={styles.body}>
            <Text style={styles.title} accessibilityRole="header">
              {text.title}
            </Text>
            <Text style={styles.text}>{text.text}</Text>

            {items.length > 1 && (
              <View style={styles.dots} accessibilityLabel={t.counter(index + 1, items.length)}>
                {items.map((n, i) => (
                  <View key={n.id} style={[styles.dot, i === index && styles.dotOn]} />
                ))}
              </View>
            )}

            {last ? (
              <>
                {item.href && <Button label={t.tryIt} icon="sparkles" onPress={tryIt} />}
                <Button label={t.close} variant={item.href ? 'light' : 'primary'} onPress={closeNews} />
              </>
            ) : (
              <>
                <Button label={t.next} onPress={() => setIndex((i) => i + 1)} />
                <Pressable onPress={closeNews} accessibilityRole="button" style={styles.skip}>
                  <Text style={styles.skipText}>{t.close}</Text>
                </Pressable>
              </>
            )}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(21,25,28,0.55)', justifyContent: 'center', padding: spacing.lg },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, overflow: 'hidden', maxWidth: 420, width: '100%', alignSelf: 'center' },
  hero: { height: 170, alignItems: 'center', justifyContent: 'center', gap: 14 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  badgeText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', letterSpacing: 0.8 },
  iconCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#2A1D5C',
    shadowOpacity: 0.25,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  body: { padding: spacing.lg, gap: spacing.md },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700', color: colors.text, textAlign: 'center' },
  text: { fontSize: 15, lineHeight: 22, color: colors.textMuted, textAlign: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.border },
  dotOn: { width: 20, backgroundColor: colors.accent },
  skip: { alignSelf: 'center', padding: spacing.sm },
  skipText: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
});
