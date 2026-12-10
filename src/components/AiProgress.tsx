import { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, spacing } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { tr } from '@/i18n';

export type AiTask = 'chat' | 'plan' | 'training' | 'recipe' | 'photo' | 'guide' | 'review';

/** Hvilken tekst der vises efter et antal sekunder. Ren funktion, så den kan testes. */
export function aiStage(seconds: number): 'send' | 'read' | 'think' | 'write' | 'slow' {
  if (seconds < 2) return 'send';
  if (seconds < 5) return 'read';
  if (seconds < 9) return 'think';
  if (seconds < 25) return 'write';
  return 'slow';
}

/**
 * Vises, mens brugerens egen AI arbejder: prikker der bevæger sig, en tekst der skifter
 * (sender → læser → tænker → skriver) og sekunder, så man kan se, at appen ikke er gået i stå.
 * `label` (fx "Skriver planen: morgenmad …") vinder over de faste tekster.
 */
export function AiProgress({ task, label, bubble = false }: { task: AiTask; label?: string; bubble?: boolean }) {
  const t = tr.aiProgress;
  const reduced = useReducedMotion();
  const [seconds, setSeconds] = useState(0);
  const anims = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

  useEffect(() => {
    const start = Date.now();
    const id = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const loops = anims.map((a, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 150),
          Animated.timing(a, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(a, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay((2 - i) * 150),
        ]),
      ),
    );
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [anims, reduced]);

  const stage = aiStage(seconds);
  const text =
    label ||
    (stage === 'read' ? t.read[task] : stage === 'write' ? t.write[task] : stage === 'think' ? t.think : stage === 'slow' ? t.slow : t.send);

  const dotColors = [colors.ringStart, colors.accent, colors.ringEnd];
  return (
    <View style={[styles.wrap, bubble && styles.bubble]} accessible accessibilityLabel={text} accessibilityLiveRegion="polite">
      <View style={styles.dots}>
        {anims.map((a, i) => (
          <Animated.View
            key={i}
            style={[
              styles.dot,
              { backgroundColor: dotColors[i], transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] },
            ]}
          />
        ))}
      </View>
      <View style={styles.flex}>
        <Text style={styles.text}>{text}</Text>
        {seconds >= 5 && <Text style={styles.seconds}>{t.seconds(seconds)}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingVertical: 6 },
  bubble: {
    alignSelf: 'flex-start',
    maxWidth: '90%',
    backgroundColor: colors.card,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  dots: { flexDirection: 'row', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  flex: { flexShrink: 1, gap: 2 },
  text: { fontSize: 14, lineHeight: 20, color: colors.text },
  seconds: { fontSize: 12, color: colors.textMuted, fontVariant: ['tabular-nums'] },
});
