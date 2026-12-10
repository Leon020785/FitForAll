import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { ActivityKind } from '@/lib/gps/track';

const W = 140;
const H = 84;
const STROKE = { stroke: colors.text, strokeWidth: 4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

/** Figuren til hver aktivitet (tegnet, ingen emoji). */
function Rider({ kind }: { kind: ActivityKind }) {
  if (kind === 'ride') {
    return (
      <G {...STROKE}>
        <Circle cx={72} cy={14} r={7} fill={colors.text} />
        <Path d="M69 21 L58 40" />
        <Path d="M66 26 L88 36" />
        <Path d="M58 40 L72 52 L66 66" />
      </G>
    );
  }
  if (kind === 'run') {
    return (
      <G {...STROKE}>
        <Circle cx={74} cy={12} r={7} fill={colors.text} />
        <Path d="M72 20 L66 44" />
        <Path d="M71 27 L82 34 L88 26" />
        <Path d="M71 27 L60 32" />
        <Path d="M66 44 L78 56 L88 56" />
        <Path d="M66 44 L58 60 L50 70" />
      </G>
    );
  }
  return (
    <G {...STROKE}>
      <Circle cx={70} cy={12} r={7} fill={colors.text} />
      <Path d="M70 20 L70 46" />
      <Path d="M70 27 L78 42" />
      <Path d="M70 27 L62 42" />
      <Path d="M70 46 L78 72" />
      <Path d="M70 46 L62 72" />
    </G>
  );
}

function Bike() {
  return (
    <G stroke={colors.accent} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" fill="none">
      <Circle cx={46} cy={66} r={14} />
      <Circle cx={100} cy={66} r={14} />
      <Path d="M46 66 L66 66 L86 44 L60 44 Z" />
      <Path d="M86 44 L100 66" />
      <Path d="M60 44 L56 36 M50 36 L62 36" />
      <Path d="M86 44 L88 36 L96 34" />
    </G>
  );
}

/**
 * Lille animation, når man vælger aktivitet i GPS: på cykling hopper figuren op på cyklen,
 * ved løb og gang hopper den ind og løber/går på stedet. Står stille med "Reducer bevægelse".
 */
export function ActivityBuddy({ kind }: { kind: ActivityKind }) {
  const reduced = useReducedMotion();
  const hop = useRef(new Animated.Value(1)).current;
  const bob = useRef(new Animated.Value(0)).current;
  const first = useRef(true);

  // Hop ind ved hvert skift (ikke første gang skærmen vises).
  useEffect(() => {
    if (first.current || reduced) {
      first.current = false;
      hop.setValue(1);
      return;
    }
    hop.setValue(0);
    Animated.spring(hop, { toValue: 1, friction: 5, tension: 70, useNativeDriver: true }).start();
  }, [kind, reduced, hop]);

  // Små bevægelser på stedet: løb hurtigt, gang roligt, cykel blødt.
  useEffect(() => {
    if (reduced) {
      bob.setValue(0);
      return;
    }
    const ms = kind === 'run' ? 260 : kind === 'walk' ? 520 : 400;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bob, { toValue: 1, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(bob, { toValue: 0, duration: ms, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [kind, reduced, bob]);

  // Cykel: figuren kommer bagfra og oppefra og lander i sadlen. Løb/gang: hopper ned fra oven.
  const translateX = hop.interpolate({ inputRange: [0, 1], outputRange: [kind === 'ride' ? -34 : 0, 0] });
  const translateY = Animated.add(
    hop.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-6, -26, 0] }),
    bob.interpolate({ inputRange: [0, 1], outputRange: [0, kind === 'walk' ? -2 : -4] }),
  );

  return (
    <View style={styles.wrap} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Line x1={8} y1={81} x2={W - 8} y2={81} stroke={colors.border} strokeWidth={3} strokeLinecap="round" />
        {kind === 'ride' && <Bike />}
      </Svg>
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX }, { translateY }] }]}>
        <Svg width={W} height={H}>
          <Rider kind={kind} />
        </Svg>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: W, height: H, alignSelf: 'center' },
});
