import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { getSleepToday, saveSleep, useSleep, useSleepSource } from '@/hooks/useSleep';
import { healthSleepSupported, readSleepFromHealth } from '@/lib/health-sleep';
import { tr } from '@/i18n';
import { DEFAULT_SLEEP_MIN, SLEEP_STEP_MIN, clampSleep, sleepStatus, splitMinutes } from '@/lib/sleep';
import { Icon } from '@/components/ui/Icon';

const NIGHT = '#4B4FA8';

/** "Søvn i nat": skriv hvor længe du har sovet, og se om det er nok til din alder. */
export function SleepCard({ range }: { range: [number, number] }) {
  const t = tr.sleep;
  const saved = useSleep();
  const source = useSleepSource();
  const [editing, setEditing] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [healthMsg, setHealthMsg] = useState<string | null>(null);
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

  const fromHealth = async () => {
    setFetching(true);
    setHealthMsg(null);
    const r = await readSleepFromHealth();
    setFetching(false);
    if (r.ok) {
      await saveSleep(r.minutes, 'health');
      setEditing(false);
    } else {
      setHealthMsg(r.reason === 'none' ? t.healthNone : t.healthUnavailable);
    }
  };

  const healthButton = healthSleepSupported ? (
    <Pressable onPress={fromHealth} disabled={fetching} accessibilityRole="button" accessibilityState={{ busy: fetching }} style={styles.health}>
      <Icon name="heart" size={16} color="#E0245E" />
      <Text style={styles.healthText}>{fetching ? t.healthFetching : t.healthButton}</Text>
    </Pressable>
  ) : null;

  const showForm = editing || saved === null;
  const value = showForm ? draft : saved!;
  const { h, m } = splitMinutes(value);
  const status = sleepStatus(value, range);

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.iconTitle}>
          <Icon name="sleep" size={18} />
          <Text style={styles.title} accessibilityRole="header">{t.title}</Text>
        </View>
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
          {healthButton}
        </>
      ) : (
        <>
          <Text style={styles.value}>{t.hm(h, m)}</Text>
          {source === 'health' && <Text style={styles.small}>{t.fromHealth}</Text>}
          <Text style={styles.text}>{t.status[status](range[0], range[1])}</Text>
          {healthButton}
        </>
      )}
      {healthMsg && (
        <Text style={styles.small} accessibilityLiveRegion="polite">
          {healthMsg}
        </Text>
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
    backgroundColor: colors.sleepBox,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: { fontSize: 24, fontWeight: '600', color: NIGHT },
  save: { minHeight: MIN_TOUCH, borderRadius: 14, backgroundColor: NIGHT, alignItems: 'center', justifyContent: 'center' },
  health: { minHeight: MIN_TOUCH, borderRadius: 14, borderWidth: 1, borderColor: NIGHT, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' },
  healthText: { fontSize: 15, fontWeight: '600', color: NIGHT },
  saveText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  iconTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
});
