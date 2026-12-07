import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { useStepBurn } from '@/hooks/useSteps';
import { colors, radius, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { todayKey } from '@/lib/food-log/food-log';
import { formatNumber } from '@/lib/format';
import { addDays } from '@/lib/training/calendar';
import { sumBurned, type WorkoutEntry } from '@/lib/training/training';
import { Icon } from '@/components/ui/Icon';

/** Mandag i denne uge. */
function weekStart(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  return addDays(today, -((new Date(y, m - 1, d).getDay() + 6) % 7));
}

/** "Din forbrænding": i dag og denne uge – kcal, minutter og antal træninger. */
export function BurnStatus() {
  const t = tr.burn;
  const { entries, loadRange, revision } = useTraining();
  const today = todayKey();
  const [week, setWeek] = useState<WorkoutEntry[]>([]);
  useEffect(() => {
    loadRange(weekStart(today), today).then(setWeek);
  }, [today, revision, loadRange]);

  const stepBurn = useStepBurn();
  const trained = sumBurned(entries);
  // Ekstra skridt tæller med i dagens forbrænding (ikke i ugen – Android kender kun dagens skridt).
  const day = { ...trained, kcal: trained.kcal + stepBurn.extraKcal };
  const wk = sumBurned(week);
  return (
    <View style={styles.card} accessible accessibilityLabel={`${t.title}. ${t.today}: ${day.kcal} kcal. ${t.week}: ${wk.kcal} kcal`}>
      <View style={styles.titleRow}>
        <Icon name="flame" size={17} />
        <Text style={styles.title}>{t.title}</Text>
      </View>
      <View style={styles.row}>
        <Stat label={t.today} kcal={day.kcal} line={t.line(day.minutes, entries.length)} />
        <Stat label={t.week} kcal={wk.kcal} line={t.line(wk.minutes, week.length)} />
      </View>
      {entries.length === 0 && <Text style={styles.small}>{t.none}</Text>}
    </View>
  );
}

function Stat({ label, kcal, line }: { label: string; kcal: number; line: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.small}>{label}</Text>
      <Text style={styles.value}>
        {formatNumber(kcal)} <Text style={styles.unit}>kcal</Text>
      </Text>
      <Text style={styles.small}>{line}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  row: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.sm, padding: 12, gap: 2 },
  value: { fontSize: 22, fontWeight: '700', color: colors.text },
  unit: { fontSize: 13, fontWeight: '400', color: colors.textMuted },
  small: { fontSize: 12, color: colors.textMuted },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
