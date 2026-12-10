import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Pressable, Share, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { tr } from '@/i18n';
import { formatNumber } from '@/lib/format';
import type { PersonalRecord } from '@/lib/training/report';

export interface CelebrationData {
  name: string;
  minutes: number;
  sets: number;
  volume: number;
  record: PersonalRecord | null;
  weekDone: number;
  weekPlanned: number | null;
  /** Udstrækninger til de trænede muskler ("Stræk ud"). */
  stretches: string[];
}

const CONFETTI_COLORS = [colors.ringStart, colors.ringEnd, colors.gold, colors.burn];

/** Konfetti, der falder én gang. Slås fra, hvis telefonen har "Reducer bevægelse". */
function Confetti() {
  const { width } = useWindowDimensions();
  const reduced = useReducedMotion();
  const pieces = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        x: (i * 97) % width,
        delay: (i * 53) % 600,
        rotate: (i * 47) % 360,
        color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
        round: i % 3 === 0,
      })),
    [width],
  );
  const fall = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (reduced) return;
    Animated.timing(fall, { toValue: 1, duration: 2600, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
  }, [fall, reduced]);
  if (reduced) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((p, i) => (
        <Animated.View
          key={i}
          style={[
            p.round ? styles.confettiRound : styles.confetti,
            {
              left: p.x,
              backgroundColor: p.color,
              opacity: fall.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
              transform: [
                { translateY: fall.interpolate({ inputRange: [0, 1], outputRange: [-40 - p.delay / 4, 380 + p.delay / 2] }) },
                { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: [`${p.rotate}deg`, `${p.rotate + 360}deg`] }) },
              ],
            },
          ]}
        />
      ))}
    </View>
  );
}

/** Skærmen efter "Færdig": fejrer passet og en evt. ny rekord. */
export function Celebration({ data, onDone, onStretch }: { data: CelebrationData; onDone: () => void; onStretch?: () => void }) {
  const t = tr.workout;
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const pop = useRef(new Animated.Value(reduced ? 1 : 0.6)).current;
  useEffect(() => {
    if (!reduced) Animated.spring(pop, { toValue: 1, friction: 4, useNativeDriver: true }).start();
  }, [pop, reduced]);

  const r = data.record;
  const weekText =
    data.weekPlanned === null
      ? null
      : data.weekDone >= data.weekPlanned
        ? t.weekGoalReached
        : t.weekLine(data.weekDone, data.weekPlanned);

  return (
    <View style={[styles.fill, { paddingTop: insets.top + 60, paddingBottom: insets.bottom + 24 }]}>
      <Confetti />
      <View style={styles.center}>
        <Animated.View style={{ transform: [{ scale: pop }] }}>
          <LinearGradient colors={[colors.gold, colors.burn]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.trophy}>
            <Svg width={58} height={58} viewBox="0 0 24 24" fill="none" stroke={colors.ink} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
              {r ? (
                <Path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" />
              ) : (
                <Path d="M5 12.5l4.5 4.5L19 7.5" />
              )}
            </Svg>
          </LinearGradient>
        </Animated.View>
        <Text style={styles.tag}>{r ? t.newRecord : t.doneTag}</Text>
        <Text style={styles.title} accessibilityRole="header">
          {r ? t.recordTitle(r.name, formatNumber(r.kg)) : t.doneTitle}
        </Text>
        <Text style={styles.text}>{r ? t.recordText(formatNumber(Math.round((r.kg - r.previousKg) * 10) / 10)) : t.doneText}</Text>

        <View style={styles.stats}>
          <Stat value={String(data.minutes)} label={t.statMin} />
          <Stat value={String(data.sets)} label={t.statSets} />
          <Stat value={formatNumber(data.volume)} label={t.statVolume} />
        </View>

        {weekText && (
          <View style={styles.week}>
            <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.gold} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M12 3c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-2 1-3 1-3s1 1.5 2 1.5c0-2.5-1-4.5 1-6.5z" />
            </Svg>
            <Text style={styles.weekText}>{weekText}</Text>
          </View>
        )}
      </View>

      <View style={styles.buttons}>
        {onStretch && (
          <Pressable onPress={onStretch} accessibilityRole="button" style={styles.stretch}>
            <Text style={styles.primaryText}>{tr.stretch.celebrationButton}</Text>
          </Pressable>
        )}
        <Pressable onPress={onDone} accessibilityRole="button" style={onStretch ? styles.secondary : styles.primary}>
          <Text style={onStretch ? styles.secondaryText : styles.primaryText}>{t.finish}</Text>
        </Pressable>
        <Pressable
          onPress={() => Share.share({ message: t.shareMessage(data.name, data.minutes) }).catch(() => undefined)}
          accessibilityRole="button"
          style={styles.secondary}
        >
          <Text style={styles.secondaryText}>{t.share}</Text>
        </Pressable>
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, backgroundColor: colors.ink, paddingHorizontal: 28, justifyContent: 'space-between' },
  center: { alignItems: 'center', gap: 14 },
  confetti: { position: 'absolute', top: 0, width: 10, height: 18, borderRadius: 3 },
  confettiRound: { position: 'absolute', top: 0, width: 10, height: 10, borderRadius: 5 },
  trophy: { width: 120, height: 120, borderRadius: 40, alignItems: 'center', justifyContent: 'center' },
  tag: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, color: colors.gold },
  title: { fontSize: 30, lineHeight: 36, fontWeight: '700', color: '#FFFFFF', textAlign: 'center' },
  text: { fontSize: 15, lineHeight: 23, color: colors.onInkMuted, textAlign: 'center' },
  stats: { flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 8 },
  stat: { flex: 1, backgroundColor: colors.inkRaised, borderRadius: 18, paddingVertical: 14, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '700', color: '#FFFFFF' },
  statLabel: { fontSize: 12, color: colors.onInkFaint },
  week: { flexDirection: 'row', alignItems: 'center', gap: 12, alignSelf: 'stretch', backgroundColor: colors.inkRaised, borderRadius: 18, padding: 14 },
  weekText: { flex: 1, fontSize: 14, lineHeight: 20, color: '#FFFFFF' },
  buttons: { gap: 10 },
  primary: { minHeight: 56, borderRadius: radius.md, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontSize: 17, fontWeight: '600', color: colors.ink },
  stretch: { minHeight: 56, borderRadius: radius.md, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  secondary: { minHeight: MIN_TOUCH + 4, borderRadius: 16, borderWidth: 1.5, borderColor: '#4A5056', alignItems: 'center', justifyContent: 'center' },
  secondaryText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
});
