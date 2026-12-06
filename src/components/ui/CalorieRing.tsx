import { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';

import { Text } from './Text';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface Props {
  /** 0–1: hvor stor en del af ringen der er fyldt. */
  progress: number;
  value: string;
  caption: string;
  size?: number;
  accessibilityLabel: string;
  /** Valgfri indre ring (fx vand), 0–1. */
  inner?: { progress: number; color: string; track: string };
}

/** Kalorie-ring med farveovergang. Fylder sig op, når den vises. */
export function CalorieRing({ progress, value, caption, size = 170, accessibilityLabel, inner }: Props) {
  const reduced = useReducedMotion();
  const stroke = Math.round(size * 0.09);
  const r = (size - stroke) / 2;
  const circumference = 2 * Math.PI * r;

  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: reduced ? 0 : 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [progress, inner?.progress, reduced, anim]);

  const clamp = (v: number) => Math.max(0, Math.min(v, 1));
  const outerOffset = anim.interpolate({ inputRange: [0, 1], outputRange: [circumference, circumference * (1 - clamp(progress))] });
  const c = size / 2;
  // Indre ring: tyndere, lige inden for den ydre.
  const innerStroke = Math.round(stroke * 0.6);
  const innerR = r - stroke / 2 - innerStroke / 2 - 4;
  const innerCirc = 2 * Math.PI * innerR;
  const innerOffset = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [innerCirc, innerCirc * (1 - clamp(inner?.progress ?? 0))],
  });

  return (
    <View style={{ width: size, height: size }} accessible accessibilityLabel={accessibilityLabel}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors.ringStart} />
            <Stop offset="1" stopColor={colors.ringEnd} />
          </LinearGradient>
        </Defs>
        <Circle cx={c} cy={c} r={r} stroke={colors.ringTrack} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={c}
          cy={c}
          r={r}
          stroke="url(#ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={outerOffset}
          transform={`rotate(-90 ${c} ${c})`}
        />
        {inner && (
          <>
            <Circle cx={c} cy={c} r={innerR} stroke={inner.track} strokeWidth={innerStroke} fill="none" />
            <AnimatedCircle
              cx={c}
              cy={c}
              r={innerR}
              stroke={inner.color}
              strokeWidth={innerStroke}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${innerCirc} ${innerCirc}`}
              strokeDashoffset={innerOffset}
              transform={`rotate(-90 ${c} ${c})`}
            />
          </>
        )}
      </Svg>
      <View style={StyleSheet.absoluteFill}>
        <View style={styles.center}>
          <Text style={[styles.value, { fontSize: Math.round(size * 0.17) }]}>{value}</Text>
          <Text style={styles.caption}>{caption}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  value: { fontWeight: '700' },
  caption: { fontSize: 12, color: colors.textMuted },
});
