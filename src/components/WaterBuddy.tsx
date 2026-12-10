import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { waterMood, type WaterMood } from '@/lib/water';

const ROBOT = require('../../assets/images/splash-icon.png');

/** Robottens holdning: hældning (grader), hvor meget den hænger (andel af størrelsen) og hvor tydelig den er. */
const POSE: Record<WaterMood, { tilt: number; droop: number; opacity: number }> = {
  dry: { tilt: -16, droop: 0.1, opacity: 0.6 },
  low: { tilt: -7, droop: 0.05, opacity: 0.85 },
  good: { tilt: 0, droop: 0, opacity: 1 },
  full: { tilt: 0, droop: -0.02, opacity: 1 },
};

/**
 * Vand-figuren: appens robot i et glas. Mangler man vand, er glasset tomt, og robotten hænger
 * mat og træt. For hvert glas stiger vandet med en lille bølge, robotten hopper og retter sig op.
 * Ved målet hopper den glad. Er "Reducer bevægelse" slået til, står alt stille.
 */
export function WaterBuddy({ progress, size = 96 }: { progress: number; size?: number }) {
  const mood = waterMood(progress);
  const pose = POSE[mood];
  const reduced = useReducedMotion();
  const level = Math.max(0, Math.min(1, progress));

  const [fill] = useState(() => new Animated.Value(level));
  const [pose$] = useState(() => ({ tilt: new Animated.Value(pose.tilt), droop: new Animated.Value(pose.droop), opacity: new Animated.Value(pose.opacity) }));
  const [jump] = useState(() => new Animated.Value(0));
  const [loop] = useState(() => new Animated.Value(0));
  const [wave] = useState(() => new Animated.Value(0));
  const prev = useRef(level);

  // Vandet stiger (eller falder) blødt, og robotten skifter holdning.
  useEffect(() => {
    const duration = reduced ? 0 : 700;
    Animated.parallel([
      Animated.timing(fill, { toValue: level, duration, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      Animated.timing(pose$.tilt, { toValue: pose.tilt, duration, useNativeDriver: true }),
      Animated.timing(pose$.droop, { toValue: pose.droop, duration, useNativeDriver: true }),
      Animated.timing(pose$.opacity, { toValue: pose.opacity, duration, useNativeDriver: true }),
    ]).start();
    const drank = level > prev.current;
    prev.current = level;
    if (!drank || reduced) return;
    // Et lille hop for hvert glas.
    jump.setValue(0);
    Animated.sequence([
      Animated.timing(jump, { toValue: 1, duration: 180, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.spring(jump, { toValue: 0, friction: 4, useNativeDriver: true }),
    ]).start();
  }, [level, pose, reduced, fill, pose$, jump]);

  // Hele tiden: tør = langsom træt vuggen, glad = let vippen. Bølgen på vandet glider frem og tilbage.
  useEffect(() => {
    if (reduced) return;
    const slow = mood === 'dry' || mood === 'low';
    const sway = Animated.loop(
      Animated.sequence([
        Animated.timing(loop, { toValue: 1, duration: slow ? 1800 : 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(loop, { toValue: 0, duration: slow ? 1800 : 700, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    const waves = Animated.loop(Animated.timing(wave, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: true }));
    sway.start();
    waves.start();
    return () => {
      sway.stop();
      waves.stop();
    };
  }, [mood, reduced, loop, wave]);

  const happy = mood === 'good' || mood === 'full';
  const bobAmount = mood === 'full' ? size * 0.06 : happy ? size * 0.025 : 0;
  const swayDeg = happy ? 3 : 4;

  return (
    <View style={[styles.glass, { width: size, height: size, borderRadius: size * 0.26 }]} importantForAccessibility="no-hide-descendants">
      {/* Vandet: en fuld flade, der skubbes op nedefra. */}
      <Animated.View
        style={[
          styles.water,
          { height: size, transform: [{ translateY: fill.interpolate({ inputRange: [0, 1], outputRange: [size, size * 0.08] }) }] },
        ]}
      >
        {[0, 1].map((i) => (
          <Animated.View
            key={i}
            style={[
              styles.wave,
              i === 1 && styles.waveBack,
              {
                width: size * 2,
                height: size * 0.22,
                borderRadius: size * 0.11,
                top: -size * 0.08 - i * size * 0.03,
                left: -size * (0.5 + i * 0.3),
                transform: [{ translateX: wave.interpolate({ inputRange: [0, 0.5, 1], outputRange: i ? [size * 0.25, 0, size * 0.25] : [0, size * 0.25, 0] }) }],
              },
            ]}
          />
        ))}
      </Animated.View>

      <Animated.View
        style={{
          opacity: pose$.opacity,
          transform: [
            { translateY: Animated.add(Animated.multiply(pose$.droop, size), Animated.add(Animated.multiply(jump, -size * 0.18), Animated.multiply(loop, -bobAmount))) },
            { rotate: Animated.add(pose$.tilt, Animated.multiply(loop, happy ? swayDeg : -swayDeg)).interpolate({ inputRange: [-90, 90], outputRange: ['-90deg', '90deg'] }) },
            { scale: jump.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
          ],
        }}
      >
        <Image source={ROBOT} style={{ width: size * 0.86, height: size * 0.86 }} contentFit="contain" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  glass: { overflow: 'hidden', backgroundColor: colors.waterTrack, alignItems: 'center', justifyContent: 'center' },
  water: { position: 'absolute', left: 0, right: 0, top: 0, backgroundColor: colors.water },
  wave: { position: 'absolute', backgroundColor: colors.water },
  waveBack: { opacity: 0.45 },
});
