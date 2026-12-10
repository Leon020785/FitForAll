import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { MACRO_COLORS } from '@/components/MacroSummary';
import { colors } from '@/constants/theme';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { tr } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { MACROS, gramsOf, type MacroGrams } from '@/lib/macros';
import { ringSegments } from '@/lib/ring-segments';

import { Text } from './Text';

const GROW_MS = 900;

interface Props {
  eaten: MacroGrams & { kcal: number };
  /** Dagens mål i kcal (null = ukendt, fx børn eller manglende profil). */
  target: number | null;
  /** Lille tekst øverst i midten, fx "I dag". */
  label?: string;
  /** Det store tal i midten. */
  value: string;
  /** Teksten under tallet, fx "af 2.230 kcal". */
  caption: string;
  /** Vis teksten under tallet i advarselsfarve (over målet). */
  warn?: boolean;
  size?: number;
  /** Vis protein/kulhydrat/fedt i gram under ringen. */
  legend?: boolean;
  accessibilityLabel: string;
}

/**
 * Én tyk ring delt i protein, kulhydrat og fedt – fyldt i forhold til dagens mål.
 * Vokser frem, når den vises (stille med "Reducer bevægelse").
 */
export function MacroRing({ eaten, target, label, value, caption, warn, size = 220, legend = true, accessibilityLabel }: Props) {
  const reduced = useReducedMotion();
  const [grow, setGrow] = useState(reduced ? 1 : 0);
  const key = `${eaten.kcal}-${eaten.proteinG}-${eaten.carbsG}-${eaten.fatG}-${target}`;

  useEffect(() => {
    if (reduced) {
      setGrow(1);
      return;
    }
    let frame = 0;
    const start = Date.now();
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / GROW_MS);
      setGrow(1 - (1 - t) ** 3);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    setGrow(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [key, reduced]);

  const stroke = Math.round(size * 0.09);
  const r = (size - stroke) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  const segments = ringSegments(eaten, target);

  return (
    <View style={styles.wrap}>
      <View style={{ width: size, height: size }} accessible accessibilityRole="image" accessibilityLabel={accessibilityLabel}>
        <Svg width={size} height={size}>
          <Circle cx={c} cy={c} r={r} stroke={colors.lavender} strokeWidth={stroke} fill="none" />
          {segments.map((s) => (
            <Circle
              key={s.macro}
              cx={c}
              cy={c}
              r={r}
              stroke={MACRO_COLORS[s.macro]}
              strokeWidth={stroke}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${Math.max(0.01, s.length * grow * circ)} ${circ}`}
              transform={`rotate(${-90 + s.start * grow * 360} ${c} ${c})`}
            />
          ))}
        </Svg>
        <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
          {label ? <Text style={styles.label}>{label}</Text> : null}
          <Text style={[styles.value, { fontSize: Math.round(size * 0.17) }]} numberOfLines={1} adjustsFontSizeToFit>
            {value}
          </Text>
          <Text style={[styles.caption, warn && styles.warn]}>{caption}</Text>
        </View>
      </View>
      {legend && (
        <View style={styles.legend} importantForAccessibility="no-hide-descendants">
          {MACROS.map((m) => (
            <View key={m} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: MACRO_COLORS[m] }]} />
              <Text style={styles.legendText}>
                {tr.macros.names[m]} {formatNumber(Math.round(gramsOf(eaten, m)))} g
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: 10 },
  center: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24 },
  label: { fontSize: 13, color: colors.accentDark, fontWeight: '600' },
  value: { fontWeight: '800', color: colors.text },
  caption: { fontSize: 13, color: colors.textMuted },
  warn: { color: '#B4542A', fontWeight: '600' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 14 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 9, height: 9, borderRadius: 5 },
  legendText: { fontSize: 12, color: colors.textMuted },
});
