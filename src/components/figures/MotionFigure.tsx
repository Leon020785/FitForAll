import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useProfile } from '@/context/ProfileContext';

import { photosFor } from './exercise-photos';
import {
  between,
  equipmentPath,
  fixedPath,
  GROUND,
  limbPath,
  MOTIONS,
  skeleton,
  torsoPath,
  type MotionId,
} from '@/lib/figures/poses';

/** Baggrundsfarven i øvelsesbillederne (#F1EEF6). */
const PHOTO_BG = '#ECE9F5';

/** Ca. 30 billeder i sekundet er nok til en glat figur og sparer batteri. */
const FRAME_MS = 33;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * En animeret figur, der viser bevægelsen (fx dødløft fra gulv til stående).
 * Med "Reducer bevægelse" slået til står figuren stille i slutstillingen.
 */
function StickFigure({
  motion,
  size = 72,
  background = colors.card,
  label,
}: {
  motion: MotionId;
  size?: number;
  background?: string;
  /** Tekst til skærmlæser, fx "Dødløft – animation". */
  label?: string;
}) {
  const reduced = useReducedMotion();
  const mo = MOTIONS[motion];
  const [t, setT] = useState(1);

  useEffect(() => {
    if (reduced) {
      setT(1);
      return;
    }
    let frame = 0;
    let last = 0;
    const start = Date.now();
    const tick = () => {
      const now = Date.now();
      if (now - last >= FRAME_MS) {
        last = now;
        // Frem og tilbage: 0 → 1 → 0 med en lille pause i hver ende.
        const cycle = (now - start) / mo.ms;
        const phase = cycle % 2;
        const raw = phase < 1 ? phase : 2 - phase;
        setT(ease(Math.min(1, Math.max(0, (raw - 0.1) / 0.8))));
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [mo, reduced]);

  const s = useMemo(() => skeleton(between(mo.a, mo.b, t)), [mo, t]);
  const fixed = useMemo(() => fixedPath(mo.equipment), [mo]);
  const eq = equipmentPath(s, mo.equipment, mo.holdFar);
  const limb = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round', strokeWidth: 5 } as const;

  return (
    <View
      style={{ width: size, height: size, borderRadius: size / 4, backgroundColor: background, overflow: 'hidden' }}
      accessible={!!label}
      accessibilityRole="image"
      accessibilityLabel={label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
    >
      <Svg width={size} height={size} viewBox="-10 -16 120 112">
        <Path d={`M-10 ${GROUND}H110`} stroke={colors.accentTint} strokeWidth={3} />
        {fixed !== '' && <Path d={fixed} stroke={colors.textMuted} strokeOpacity={0.45} {...limb} strokeWidth={3} />}
        <Path d={limbPath(s, 'F')} stroke={colors.accent} strokeOpacity={0.4} {...limb} />
        <Path d={torsoPath(s)} stroke={colors.accentDark} strokeWidth={8} strokeLinecap="round" />
        <Circle cx={s.head.x} cy={s.head.y} r={6.5} fill={colors.accentDark} />
        <Path d={limbPath(s, 'N')} stroke={colors.accent} {...limb} />
        {eq !== '' && <Path d={eq} stroke={colors.text} {...limb} strokeWidth={3} />}
      </Svg>
    </View>
  );
}

/** Viser billeder (start ↔ slut med glidende overgang), når de findes – ellers streg-figuren. */
export function MotionFigure(props: {
  motion: MotionId;
  /** Skabelonøvelsens id (fx "frontSquat"), så den får sit eget billede frem for bevægelsens. */
  exercise?: string | null;
  size?: number;
  background?: string;
  label?: string;
}) {
  const { values } = useProfile();
  const reduced = useReducedMotion();
  const photos = photosFor([props.exercise, props.motion], values.sex);
  // Kun rigtige billeder – ingen tegnede streg-figurer (Leons beslutning 10. dec.).
  if (!photos) return null;
  if ('anim' in photos) {
    const size = props.size ?? 72;
    return (
      <View
        style={{ width: size, height: size, borderRadius: size / 4, backgroundColor: PHOTO_BG, overflow: 'hidden' }}
        accessible={!!props.label}
        accessibilityRole="image"
        accessibilityLabel={props.label}
        importantForAccessibility={props.label ? 'yes' : 'no-hide-descendants'}
      >
        <Image source={photos.anim as number} style={{ width: size, height: size }} contentFit="cover" autoplay={!reduced} />
      </View>
    );
  }
  return <PhotoLoop photos={photos.pair} {...props} />;
}

function PhotoLoop({
  photos,
  motion,
  size = 72,
  background,
  label,
}: {
  photos: readonly [unknown, unknown];
  motion: MotionId;
  size?: number;
  background?: string;
  label?: string;
}) {
  // Billederne har deres egen lyse baggrund – boksen får samme farve, så kanten ikke ses.
  void background;
  const reduced = useReducedMotion();
  const fade = useRef(new Animated.Value(0)).current;
  const hold = Math.max(700, MOTIONS[motion].ms);

  useEffect(() => {
    if (reduced) {
      fade.setValue(1);
      return;
    }
    // Start → slut → start, med en kort pause i hver stilling.
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(hold),
        Animated.timing(fade, { toValue: 1, duration: 650, useNativeDriver: true }),
        Animated.delay(hold),
        Animated.timing(fade, { toValue: 0, duration: 650, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [fade, hold, reduced]);

  const box = { width: size, height: size };
  return (
    <View
      style={{ ...box, borderRadius: size / 4, backgroundColor: PHOTO_BG, overflow: 'hidden' }}
      accessible={!!label}
      accessibilityRole="image"
      accessibilityLabel={label}
      importantForAccessibility={label ? 'yes' : 'no-hide-descendants'}
    >
      <Image source={photos[0] as number} style={box} contentFit="cover" />
      <Animated.View style={[{ position: 'absolute', top: 0, left: 0, opacity: fade }, box]}>
        <Image source={photos[1] as number} style={box} contentFit="cover" />
      </Animated.View>
    </View>
  );
}
