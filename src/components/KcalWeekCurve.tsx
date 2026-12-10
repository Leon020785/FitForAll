import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Path, Text as SvgText } from 'react-native-svg';

import { Text } from '@/components/ui/Text';
import { colors, fonts } from '@/constants/theme';
import { tr } from '@/i18n';
import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { lastWeek, parseKcalHistory, withDay, type KcalHistory } from '@/lib/kcal-history';

const KEY = 'kcal_history_v1';
const W = 300;
const H = 90;
const PAD_X = 12;
const PAD_TOP = 10;
const PAD_BOTTOM = 22;

/** Blød kurve gennem punkterne (Catmull-Rom → Bézier). */
function smooth(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  let d = `M${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)},${c2x.toFixed(1)} ${c2y.toFixed(1)},${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Kalorier de sidste 7 dage som en blød kurve, med dagens mål som stiplet linje. */
export function KcalWeekCurve({ todayKcal, target }: { todayKcal: number; target: number | null }) {
  const t = tr.ringView;
  const today = todayKey();
  const [history, setHistory] = useState<KcalHistory>({});

  // Hent og opdatér dagens tal, så kurven har data de næste dage.
  useEffect(() => {
    let alive = true;
    getValue(KEY)
      .then((raw) => {
        const next = withDay(parseKcalHistory(raw), today, todayKcal);
        if (alive) setHistory(next);
        return setValue(KEY, JSON.stringify(next));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [today, todayKcal]);

  const days = useMemo(() => lastWeek({ ...history, [today]: todayKcal }, today), [history, today, todayKcal]);
  const logged = days.filter((d) => d.kcal !== null).length;
  const max = Math.max(target ?? 0, ...days.map((d) => d.kcal ?? 0), 1) * 1.1;
  const x = (i: number) => PAD_X + (i * (W - PAD_X * 2)) / 6;
  const y = (v: number) => PAD_TOP + (1 - v / max) * (H - PAD_TOP - PAD_BOTTOM);
  const points = days.map((d, i) => (d.kcal === null ? null : { x: x(i), y: y(d.kcal) }));
  const present = points.filter((p): p is { x: number; y: number } => p !== null);
  const weekday = (date: string) => (new Date(`${date}T12:00:00`).getDay() + 6) % 7;

  return (
    <View style={styles.card} accessible accessibilityLabel={`${t.week}: ${days.map((d) => d.kcal ?? 0).join(', ')} kcal`}>
      <Text style={styles.title}>{t.week}</Text>
      <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`}>
        {target ? (
          <Line x1={PAD_X} x2={W - PAD_X} y1={y(target)} y2={y(target)} stroke={colors.textMuted} strokeOpacity={0.4} strokeDasharray="4 4" />
        ) : null}
        {present.length > 1 && <Path d={smooth(present)} stroke={colors.accent} strokeWidth={3} fill="none" />}
        {points.map((p, i) =>
          p ? (
            <Circle key={i} cx={p.x} cy={p.y} r={i === 6 ? 5.5 : 4} fill={i === 6 ? colors.accent : colors.card} stroke={colors.accent} strokeWidth={2} />
          ) : null,
        )}
        {days.map((d, i) => (
          <SvgText key={d.date} x={x(i)} y={H - 6} fontSize={11} fontFamily={fonts.medium} fill={i === 6 ? colors.accentDark : colors.textMuted} textAnchor="middle">
            {tr.history.weekdays[weekday(d.date)]}
          </SvgText>
        ))}
      </Svg>
      {logged < 2 && <Text style={styles.hint}>{t.weekEmpty}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { alignSelf: 'stretch', backgroundColor: colors.lavender, borderRadius: 16, padding: 12, gap: 4 },
  title: { fontSize: 13, fontWeight: '600', color: colors.textMuted },
  hint: { fontSize: 12, color: colors.textMuted },
});
