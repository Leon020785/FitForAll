import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { tr } from '@/i18n';
import { ACTIVITY_TYPES, activitySegments } from '@/lib/activity-ring';
import { formatNumber } from '@/lib/format';
import type { WorkoutType } from '@/lib/training/training';

import { Text } from './Text';

/** Én farve pr. slags træning – samme farver overalt i appen. */
export const ACTIVITY_COLORS: Record<WorkoutType, string> = {
  strength: '#7B5BD6',
  cardio: '#D85A30',
  sport: '#378ADD',
  other: '#1D9E75',
};
export const STEPS_COLOR = '#EF9F27';

const GROW_MS = 900;

interface Props {
  byType: Record<WorkoutType, number>;
  minutesGoal: number;
  /** null = skridttæller er slået fra. */
  steps: number | null;
  stepGoal: number;
  size?: number;
}

/**
 * Træningsringen: ydre ring = minutter i dag, delt i styrke, kondition, sport og andet.
 * Indre, tyndere ring = skridt mod skridtmålet. Tallet i midten er minutter i alt.
 */
export function ActivityRing({ byType, minutesGoal, steps, stepGoal, size = 200 }: Props) {
  const t = tr.activityRing;
  const reduced = useReducedMotion();
  const [grow, setGrow] = useState(reduced ? 1 : 0);
  const total = ACTIVITY_TYPES.reduce((s, k) => s + byType[k], 0);
  const key = `${ACTIVITY_TYPES.map((k) => byType[k]).join('-')}-${steps}`;

  useEffect(() => {
    if (reduced) {
      setGrow(1);
      return;
    }
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - start) / GROW_MS);
      setGrow(1 - (1 - p) ** 3);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    setGrow(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key, reduced]);

  const stroke = Math.round(size * 0.085);
  const r = (size - stroke) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  const innerStroke = Math.round(stroke * 0.55);
  const innerR = r - stroke / 2 - innerStroke / 2 - 5;
  const innerCirc = 2 * Math.PI * innerR;
  const stepShare = steps === null ? 0 : Math.min(1, steps / Math.max(1, stepGoal));
  const segments = activitySegments(byType, minutesGoal);

  const a11y = [
    t.a11y(total, minutesGoal),
    ...ACTIVITY_TYPES.filter((k) => byType[k] > 0).map((k) => `${t.types[k]} ${byType[k]} min`),
    steps !== null ? t.stepsA11y(steps, stepGoal) : '',
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <View style={styles.wrap}>
      <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel={a11y}>
        <Svg width={size} height={size}>
          <Circle cx={c} cy={c} r={r} stroke={colors.lavender} strokeWidth={stroke} fill="none" />
          {segments.map((s) => (
            <Circle
              key={s.type}
              cx={c}
              cy={c}
              r={r}
              stroke={ACTIVITY_COLORS[s.type]}
              strokeWidth={stroke}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${Math.max(0.01, s.length * grow * circ)} ${circ}`}
              transform={`rotate(${-90 + s.start * grow * 360} ${c} ${c})`}
            />
          ))}
          {steps !== null && (
            <>
              <Circle cx={c} cy={c} r={innerR} stroke="#FAEEDA" strokeWidth={innerStroke} fill="none" />
              {stepShare > 0 && (
                <Circle
                  cx={c}
                  cy={c}
                  r={innerR}
                  stroke={STEPS_COLOR}
                  strokeWidth={innerStroke}
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={`${stepShare * grow * innerCirc} ${innerCirc}`}
                  transform={`rotate(-90 ${c} ${c})`}
                />
              )}
            </>
          )}
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          <Text style={[styles.value, { fontSize: Math.round(size * 0.17) }]}>{formatNumber(total)}</Text>
          <Text style={[styles.caption, total >= minutesGoal && styles.met]}>{total >= minutesGoal ? t.goalMet : t.of(minutesGoal)}</Text>
        </View>
      </View>
      <View style={styles.legend} importantForAccessibility="no-hide-descendants">
        {ACTIVITY_TYPES.map((k) => (
          <View key={k} style={[styles.item, byType[k] === 0 && styles.dim]}>
            <View style={[styles.dot, { backgroundColor: ACTIVITY_COLORS[k] }]} />
            <Text style={styles.legendText}>
              {t.types[k]} {byType[k]} min
            </Text>
          </View>
        ))}
        {steps !== null && (
          <View style={styles.item}>
            <View style={[styles.dot, { backgroundColor: STEPS_COLOR }]} />
            <Text style={styles.legendText}>{t.steps(formatNumber(steps), formatNumber(stepGoal))}</Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10 },
  center: { alignItems: 'center', justifyContent: 'center' },
  value: { fontWeight: '800', color: colors.text },
  caption: { fontSize: 13, color: colors.textMuted },
  met: { color: '#0F6E56', fontWeight: '700' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', columnGap: 14, rowGap: 6 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dim: { opacity: 0.45 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 12, color: colors.textMuted },
});
