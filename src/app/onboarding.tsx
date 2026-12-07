import { Image, type ImageContentPosition } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH } from '@/constants/theme';
import { tr } from '@/i18n';
import { markAllNewsSeen } from '@/hooks/useWhatsNew';
import { markOnboardingSeen } from '@/lib/onboarding';

/**
 * Fotos fra Unsplash (fri brug, også kommercielt). Kreditering i assets/images/onboarding/CREDITS.md.
 * contentPosition holder det vigtige i billedet synligt på alle skærmstørrelser.
 */
const PHOTOS: { source: number; position: ImageContentPosition }[] = [
  { source: require('../../assets/images/onboarding/styrke.jpg'), position: { top: '20%', left: '50%' } },
  { source: require('../../assets/images/onboarding/loeb.jpg'), position: { top: '25%', left: '50%' } },
  { source: require('../../assets/images/onboarding/mad.jpg'), position: { top: '55%', left: '50%' } },
];

/** Velkomstskærme: vises første gang appen åbnes. */
export default function OnboardingScreen() {
  const t = tr.onboarding;
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [page, setPage] = useState(0);
  const last = page === t.pages.length - 1;

  const finish = () => {
    markOnboardingSeen();
    // Nye brugere: ingen "nyheder" om det, appen allerede kunne.
    markAllNewsSeen();
    router.replace('/');
  };

  const next = () => {
    if (last) return finish();
    scrollRef.current?.scrollTo({ x: width * (page + 1), animated: true });
    setPage(page + 1);
  };

  return (
    <View style={styles.fill}>
      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {t.pages.map((p, i) => (
          <View key={p.tag} style={{ width }}>
            <Image
              source={PHOTOS[i].source}
              contentFit="cover"
              contentPosition={PHOTOS[i].position}
              accessibilityLabel={p.alt}
              style={StyleSheet.absoluteFill}
            />
            <LinearGradient
              colors={['rgba(21,25,28,0.35)', 'rgba(21,25,28,0)', 'rgba(21,25,28,0)', 'rgba(21,25,28,0.82)', colors.ink]}
              locations={[0, 0.22, 0.42, 0.64, 0.86]}
              style={StyleSheet.absoluteFill}
            />
            <View style={[styles.content, { paddingBottom: insets.bottom + 120 }]}>
              <View style={styles.tag}>
                <Text style={styles.tagText}>{p.tag}</Text>
              </View>
              <Text style={styles.title} accessibilityRole="header">
                {p.title}
              </Text>
              <Text style={styles.text}>{p.text}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      <View style={[styles.top, { top: insets.top + 8 }]}>
        <Text style={styles.brand}>FitForAll</Text>
        {!last && (
          <Pressable onPress={finish} accessibilityRole="button" style={styles.skip}>
            <Text style={styles.skipText}>{t.skip}</Text>
          </Pressable>
        )}
      </View>

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.dots} accessible accessibilityLabel={t.page(page + 1, t.pages.length)}>
          {t.pages.map((p, i) => (
            <View key={p.tag} style={[styles.dot, i === page && styles.dotActive]} />
          ))}
        </View>
        <Pressable onPress={next} accessibilityRole="button" style={styles.button}>
          <Text style={styles.buttonText}>{last ? t.start : t.next}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink },
  content: { flex: 1, justifyContent: 'flex-end', paddingHorizontal: 28, gap: 14 },
  tag: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  tagText: { fontSize: 12, fontWeight: '600', color: '#FFFFFF', letterSpacing: 0.4 },
  title: { fontSize: 32, lineHeight: 38, fontWeight: '700', color: '#FFFFFF' },
  text: { fontSize: 15, lineHeight: 23, color: '#D6DAD3' },
  top: { position: 'absolute', left: 22, right: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  skip: { minHeight: MIN_TOUCH, justifyContent: 'center', paddingHorizontal: 4 },
  skipText: { fontSize: 14, fontWeight: '500', color: '#FFFFFF' },
  bottom: { position: 'absolute', left: 28, right: 28, bottom: 0, gap: 16 },
  dots: { flexDirection: 'row', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.4)' },
  dotActive: { width: 22, backgroundColor: '#8CC3A6' },
  button: {
    minHeight: 56,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonText: { fontSize: 17, fontWeight: '600', color: colors.ink },
});
