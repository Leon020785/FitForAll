import { Image } from 'expo-image';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

import type { Photo } from '@/constants/photos';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/** Sekunder pr. billede, før der skiftes roligt til det næste. */
const HOLD_MS = 9000;
const FADE_MS = 1600;

/**
 * Baggrundsfoto, der lever lidt: en meget langsom zoom og et roligt skift mellem billederne.
 * Det er så langsomt, at det ikke forstyrrer. Med "Reducer bevægelse" står billedet stille.
 */
export function LivePhoto({ photos }: { photos: readonly Photo[] }) {
  const reduced = useReducedMotion();
  const zoom = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;
  const [index, setIndex] = useState(0);
  const current = useRef(0);
  const [prev, setPrev] = useState<number | null>(null);
  const list = photos.length > 0 ? photos : [];

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(zoom, { toValue: 1, duration: 14000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(zoom, { toValue: 0, duration: 14000, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, zoom]);

  useEffect(() => {
    if (reduced || list.length < 2) return;
    const timer = setInterval(() => {
      const from = current.current;
      current.current = (from + 1) % list.length;
      setPrev(from);
      setIndex(current.current);
      fade.setValue(0);
      Animated.timing(fade, { toValue: 1, duration: FADE_MS, useNativeDriver: true }).start(() => setPrev(null));
    }, HOLD_MS);
    return () => clearInterval(timer);
  }, [reduced, list.length, fade]);

  if (list.length === 0) return null;
  const scale = zoom.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const shown = list[index % list.length];
  const before = prev !== null ? list[prev % list.length] : null;

  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ scale }] }]} pointerEvents="none">
      {before && (
        <Image source={before.source} contentFit="cover" contentPosition={before.position} style={StyleSheet.absoluteFill} />
      )}
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: fade }]}>
        <Image source={shown.source} contentFit="cover" contentPosition={shown.position} style={StyleSheet.absoluteFill} />
      </Animated.View>
    </Animated.View>
  );
}
