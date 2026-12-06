import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { tr } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { DEFAULT_EATING, shiftTime, windowMinutes, type EatingTimes } from '@/lib/eating-times';

type Mode = 'set' | 'auto';

/**
 * "Mine spisetider": første og sidste måltid (± 30 min) eller "Ved ikke – giv mig et forslag".
 * Bruges i Profil og før den første kostplan.
 */
export function EatingTimesPicker({ onChosen }: { onChosen?: (t: EatingTimes) => void }) {
  const t = tr.eatingTimes;
  const { eatingTimes, setEatingTimes } = useProfile();
  const mode: Mode | null = eatingTimes?.mode ?? null;
  const times = eatingTimes?.mode === 'set' ? eatingTimes : DEFAULT_EATING;

  const choose = (next: EatingTimes) => {
    setEatingTimes(next);
    onChosen?.(next);
  };
  const setTimes = (first: string, last: string) => choose({ mode: 'set', first, last });

  const hours = Math.round(windowMinutes(times.first, times.last) / 6) / 10;

  return (
    <View style={styles.card}>
      <Text style={styles.label} accessibilityRole="header">
        {t.title}
      </Text>
      <Text style={styles.small}>{t.hint}</Text>

      <View style={styles.segment} accessibilityRole="radiogroup">
        {(['set', 'auto'] as const).map((m) => {
          const selected = mode === m;
          return (
            <Pressable
              key={m}
              onPress={() => (m === 'auto' ? choose({ mode: 'auto' }) : setTimes(times.first, times.last))}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={StyleSheet.flatten([styles.option, selected && styles.optionSelected])}
            >
              <Text style={StyleSheet.flatten([styles.optionText, selected && styles.optionTextSelected])}>
                {m === 'set' ? t.mine : t.auto}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {mode === 'set' && (
        <>
          <Stepper
            label={t.first}
            value={times.first}
            onChange={(v) => setTimes(v, times.last)}
          />
          <Stepper label={t.last} value={times.last} onChange={(v) => setTimes(times.first, v)} />
          <Text style={styles.small}>{t.window(formatNumber(hours))}</Text>
        </>
      )}
      {mode === 'auto' && <Text style={styles.small}>{t.autoHint}</Text>}
      {mode === null && <Text style={styles.small}>{t.notChosen}</Text>}
    </View>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const t = tr.eatingTimes;
  return (
    <View style={styles.stepRow}>
      <Text style={styles.stepLabel}>{label}</Text>
      <Pressable
        onPress={() => onChange(shiftTime(value, -30))}
        accessibilityRole="button"
        accessibilityLabel={t.earlier(label)}
        style={styles.stepBtn}
      >
        <Text style={styles.stepBtnText}>−</Text>
      </Pressable>
      <Text style={styles.stepValue} accessibilityLiveRegion="polite">
        {value}
      </Text>
      <Pressable
        onPress={() => onChange(shiftTime(value, 30))}
        accessibilityRole="button"
        accessibilityLabel={t.later(label)}
        style={styles.stepBtn}
      >
        <Text style={styles.stepBtnText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 16, fontWeight: '600', color: colors.text },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  segment: { flexDirection: 'row', gap: spacing.xs, padding: spacing.xs, borderRadius: 14, backgroundColor: colors.lavender },
  option: { flex: 1, minHeight: MIN_TOUCH, borderRadius: 10, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  optionSelected: { backgroundColor: colors.accent },
  optionText: { fontSize: 14, color: colors.text, textAlign: 'center' },
  optionTextSelected: { fontWeight: '600', color: '#FFFFFF' },
  stepRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepLabel: { flex: 1, fontSize: 15, color: colors.text },
  stepBtn: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center' },
  stepBtnText: { fontSize: 22, fontWeight: '700', color: colors.accentDark },
  stepValue: { minWidth: 64, textAlign: 'center', fontSize: 20, fontWeight: '700', color: colors.text },
});
