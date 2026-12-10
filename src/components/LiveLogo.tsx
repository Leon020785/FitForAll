import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useReducedMotion } from '@/hooks/useReducedMotion';

const ROBOT = require('../../assets/images/splash-icon.png');

/**
 * Farvelag, der drejer hver sin vej bag logoet. Gennemsigtige ender gør, at lagene
 * glider ind over hinanden som flydende farve.
 */
const LAYERS: { colors: [string, string, ...string[]]; seconds: number; reverse?: boolean; dx: number; dy: number }[] = [
  { colors: ['#7C4BD3', '#3D7BFF', '#00D4FF', 'transparent'], seconds: 9, dx: -0.15, dy: -0.1 },
  { colors: ['transparent', '#00E5A0', '#FFE14D', 'transparent'], seconds: 7, reverse: true, dx: 0.2, dy: 0.15 },
  { colors: ['#FF3D7F', 'transparent', 'transparent', '#FF8A00'], seconds: 11, dx: 0.1, dy: -0.2 },
];

/**
 * Appens robot-logo på en baggrund af farver, der langsomt flyder rundt.
 * Står stille, hvis brugeren har slået "Reducer bevægelse" til.
 * Animationen kører på den native tråd (useNativeDriver), så den ikke belaster appen.
 */
export function LiveLogo({ size = 56, robot = true }: { size?: number; robot?: boolean }) {
  const reduced = useReducedMotion();
  const [spins] = useState(() => LAYERS.map(() => new Animated.Value(0)));
  const [breathe] = useState(() => new Animated.Value(0));

  useEffect(() => {
    if (reduced) return;
    const loops = [
      ...spins.map((v, i) =>
        Animated.loop(Animated.timing(v, { toValue: 1, duration: LAYERS[i].seconds * 1000, easing: Easing.linear, useNativeDriver: true })),
      ),
      Animated.loop(
        Animated.sequence([
          Animated.timing(breathe, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(breathe, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ),
    ];
    loops.forEach((l) => l.start());
    return () => loops.forEach((l) => l.stop());
  }, [spins, breathe, reduced]);

  const layer = size * 2.2;
  return (
    <View
      style={[styles.box, { width: size, height: size, borderRadius: size * 0.28 }]}
      accessible={false}
      importantForAccessibility="no-hide-descendants"
    >
      {LAYERS.map((l, i) => (
        <Animated.View
          key={i}
          style={[
            styles.layer,
            {
              width: layer,
              height: layer,
              left: (size - layer) / 2 + l.dx * size,
              top: (size - layer) / 2 + l.dy * size,
              transform: [
                { rotate: spins[i].interpolate({ inputRange: [0, 1], outputRange: l.reverse ? ['360deg', '0deg'] : ['0deg', '360deg'] }) },
                { scale: breathe.interpolate({ inputRange: [0, 1], outputRange: i === 1 ? [1, 1.25] : [1.1, 0.95] }) },
              ],
            },
          ]}
        >
          <LinearGradient colors={l.colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ))}
      {robot && <Image source={ROBOT} style={{ width: size * 0.92, height: size * 0.92 }} contentFit="contain" />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: 'hidden', backgroundColor: '#14112B', alignItems: 'center', justifyContent: 'center' },
  layer: { position: 'absolute' },
});
