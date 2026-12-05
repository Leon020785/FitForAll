import { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Tre prikker, der hopper, mens coachen tænker. */
export function ThinkingDots({ label }: { label: string }) {
  const reduced = useReducedMotion();
  const anims = useRef([0, 1, 2].map(() => new Animated.Value(0))).current;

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

  const dotColors = [colors.ringStart, '#8F7BC4', colors.ringEnd];
  return (
    <View style={styles.bubble} accessible accessibilityLabel={label} accessibilityLiveRegion="polite">
      {anims.map((a, i) => (
        <Animated.View
          key={i}
          style={[
            styles.dot,
            { backgroundColor: dotColors[i], transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) }] },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: colors.card,
    borderRadius: 20,
    borderBottomLeftRadius: 6,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
