import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { MotionFigure } from '@/components/figures/MotionFigure';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import type { MotionId } from '@/lib/figures/poses';

const WARMUP_SEC = 5 * 60;

/**
 * Opvarmning før træning (5–10 min): hvordan og hvorfor.
 * Vises øverst i et pas, indtil første sæt er krydset af. Har en 5-minutters nedtælling.
 * firstExercise/firstKg: bruges til forslag om lette opvarmningssæt.
 */
export function WarmupCard({
  firstExercise,
  firstKg,
  firstMotion,
}: {
  firstExercise: string | null;
  firstKg: number | null;
  /** Figuren for dagens første øvelse (virker for alle sportsgrene). */
  firstMotion?: MotionId | null;
}) {
  const t = tr.warmup;
  const [open, setOpen] = useState(false);
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (!endsAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [endsAt]);

  const left = endsAt ? Math.max(0, Math.round((endsAt - now) / 1000)) : WARMUP_SEC;
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  const half = firstKg && firstKg > 0 ? Math.max(1, Math.round((firstKg * 0.5) / 2.5) * 2.5) : null;
  const most = firstKg && firstKg > 0 ? Math.max(1, Math.round((firstKg * 0.7) / 2.5) * 2.5) : null;

  return (
    <View style={styles.card}>
      <Pressable onPress={() => setOpen((v) => !v)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.head}>
        <View style={styles.icon}>
          <Icon name="flame" size={20} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.title} accessibilityRole="header">
            {t.title}
          </Text>
          <Text style={styles.sub}>{t.subtitle}</Text>
        </View>
        <Text style={styles.toggle}>{open ? t.hide : t.show}</Text>
      </Pressable>
      <View style={styles.strip}>
        {(
          [
            ['run', t.short1],
            ['stretch', t.short2],
            [firstMotion ?? 'squat', t.short3],
          ] as const
        ).map(([motion, label], i) => (
          <View key={i} style={styles.stripItem}>
            <MotionFigure motion={motion} size={84} background={colors.lavender} />
            <Text style={styles.stripText}>{`${i + 1}. ${label}`}</Text>
          </View>
        ))}
      </View>
      {open && (
        <>
          {[t.step1, t.step2, firstExercise ? t.step3(firstExercise, half, most) : t.step3Generic].map((step, i) => (
            <View key={i} style={styles.step}>
              <Text style={styles.num}>{i + 1}</Text>
              <Text style={styles.stepText}>{step}</Text>
            </View>
          ))}
          <View style={styles.why}>
            <Text style={styles.whyTitle}>{t.whyTitle}</Text>
            <Text style={styles.whyText}>{t.why}</Text>
            <Text style={styles.source}>{t.source}</Text>
          </View>
        </>
      )}
      {endsAt && left === 0 ? (
        <Text style={styles.done} accessibilityLiveRegion="polite">
          {t.done}
        </Text>
      ) : endsAt ? (
        <Text style={styles.clock} accessibilityLiveRegion="polite">
          {clock}
        </Text>
      ) : (
        <Button label={t.start} icon="flame" variant="dark" onPress={() => setEndsAt(Date.now() + WARMUP_SEC * 1000)} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 40, height: 40, borderRadius: 13, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700' },
  sub: { fontSize: 13, color: colors.textMuted },
  toggle: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  step: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  num: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.lavender, textAlign: 'center', lineHeight: 24, fontSize: 13, fontWeight: '700', overflow: 'hidden' },
  stepText: { flex: 1, fontSize: 15, lineHeight: 22 },
  why: { backgroundColor: colors.mint, borderRadius: radius.md, padding: 12, gap: 4 },
  whyTitle: { fontSize: 14, fontWeight: '700' },
  whyText: { fontSize: 14, lineHeight: 20 },
  source: { fontSize: 12, color: colors.textMuted },
  clock: { fontSize: 32, fontWeight: '800', textAlign: 'center' },
  strip: { flexDirection: 'row', gap: spacing.sm },
  stripItem: { flex: 1, alignItems: 'center', gap: 4 },
  stripText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  done: { fontSize: 15, fontWeight: '700', textAlign: 'center', color: colors.accentDark },
});
