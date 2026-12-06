import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { getSleepToday, saveSleep, useSleep } from '@/hooks/useSleep';
import { tr } from '@/i18n';
import { DEFAULT_SLEEP_MIN, SLEEP_STEP_MIN, clampSleep, sleepStatus, splitMinutes } from '@/lib/sleep';

const NIGHT = '#4B4FA8';

/** "😴 Søvn i nat": skriv hvor længe du har sovet, og se om det er nok til din alder. */
export function SleepCard({ range }: { range: [number, number] }) {
  const t = tr.sleep;
  const saved = useSleep();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(DEFAULT_SLEEP_MIN);
  useFocusEffect(
    useCallback(() => {
      getSleepToday();
    }, []),
  );

  const startEdit = () => {
    setDraft(saved ?? DEFAULT_SLEEP_MIN);
    setEditing(true);
  };
  const save = () => {
    saveSleep(draft);
    setEditing(false);
  };

  const showForm = editing || saved === null;
  const value = showForm ? draft : saved!;
  const { h, m } = splitMinutes(value);
  const status = sleepStatus(value, range);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Text style={styles.title} accessibilityRole="header">
          {t.title}
        </Text>
        {!showForm && (
          <Pressable onPress={startEdit} accessibilityRole="button" hitSlop={8} style={styles.edit}>
            <Text style={styles.editText}>{t.edit}</Text>
          </Pressable>
        )}
      </View>

      {showForm ? (
        <>
          <Text style={styles.small}>{t.question}</Text>
          <View style={styles.stepper}>
            <Pressable
              onPress={() => setDraft((d) => clampSleep(d - SLEEP_STEP_MIN))}
              accessibilityRole="button"
              accessibilityLabel={t.less}
              style={styles.stepButton}
            >
              <Text style={styles.stepText}>−</Text>
            </Pressable>
            <Text style={styles.value} accessibilityLiveRegion="polite">
              {t.hm(h, m)}
            </Text>
            <Pressable
              onPress={() => setDraft((d) => clampSleep(d + SLEEP_STEP_MIN))}
              accessibilityRole="button"
              accessibilityLabel={t.more}
              style={styles.stepButton}
            >
              <Text style={styles.stepText}>+</Text>
            </Pressable>
          </View>
          <Pressable onPress={save} accessibilityRole="button" style={styles.save}>
            <Text style={styles.saveText}>{t.save}</Text>
          </Pressable>
        </>
      ) : (
        <>
          <Text style={styles.value}>{t.hm(h, m)}</Text>
          <Text style={styles.text}>{t.status[status](range[0], range[1])}</Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center' },
  title: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  edit: { minHeight: 32, justifyContent: 'center', paddingHorizontal: 8 },
  editText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  text: { fontSize: 14, lineHeight: 20, color: colors.text },
  value: { fontSize: 24, fontWeight: '700', color: NIGHT, textAlign: 'center', minWidth: 120 },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  stepButton: {
    width: MIN_TOUCH + 4,
    height: MIN_TOUCH + 4,
    borderRadius: (MIN_TOUCH + 4) / 2,
    backgroundColor: '#E8E9F7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontSize: 24, fontWeight: '600', color: NIGHT },
  save: { minHeight: MIN_TOUCH, borderRadius: 14, backgroundColor: NIGHT, alignItems: 'center', justifyContent: 'center' },
  saveText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
});
