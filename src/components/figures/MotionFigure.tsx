import { useEffect, useMemo, useState } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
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

/** Ca. 30 billeder i sekundet er nok til en glat figur og sparer batteri. */
const FRAME_MS = 33;

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

/**
 * En animeret figur, der viser bevægelsen (fx dødløft fra gulv til stående).
 * Med "Reducer bevægelse" slået til står figuren stille i slutstillingen.
 */
export function MotionFigure({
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
