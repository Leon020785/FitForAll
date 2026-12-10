import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { formatRecord } from '@/components/RecordsCard';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { useRecords } from '@/hooks/useRecords';
import { tr } from '@/i18n';
import { ar } from '@/i18n/strings/ar';
import { da } from '@/i18n/strings/da';
import { en } from '@/i18n/strings/en';
import { sv } from '@/i18n/strings/sv';
import { athleteStats, daysAgo, type AthleteStat } from '@/lib/athlete';
import { todayKey } from '@/lib/food-log/food-log';
import { formatNumber, getNumberLocale } from '@/lib/format';
import type { Sport } from '@/lib/sports';
import type { WorkoutEntry } from '@/lib/training/training';

const ICONS: Record<Sport, IconName> = {
  strength: 'dumbbell',
  running: 'run',
  cycling: 'bike',
  swimming: 'swim',
  boxing: 'flame',
  football: 'football',
  yoga: 'stretch',
  walking: 'steps',
  crossfit: 'bolt',
  padel: 'target',
  tennis: 'target',
  badminton: 'target',
  basketball: 'people',
  handball: 'people',
  volleyball: 'people',
  golf: 'trophy',
  dance: 'move',
  hiking: 'compass',
};

/** Ekstra ord, der kendetegner sportens træninger (ud over navnene på alle 4 sprog). */
const KEYWORDS: Record<Sport, string[]> = {
  strength: [],
  running: [],
  cycling: [],
  walking: [],
  swimming: ['svøm', 'swim', 'simning', 'simpass', 'سباحة'],
  boxing: ['boks', 'box', 'kampsport', 'martial', 'kickbox', 'ملاكمة'],
  football: ['fodbold', 'fotboll', 'football', 'soccer', 'كرة القدم'],
  yoga: ['yoga', 'يوغا'],
  crossfit: ['crossfit', 'wod'],
  padel: [],
  tennis: [],
  badminton: [],
  basketball: ['basket'],
  handball: [],
  volleyball: ['volley'],
  golf: [],
  dance: ['dans', 'dance', 'zumba', 'رقص'],
  hiking: ['vandr', 'hike', 'hiking', 'vandring', 'trekking'],
};

function sportNames(sport: Sport): string[] {
  return [da, sv, en, ar].flatMap((s) => s.sports.names[sport].split('/')).concat(KEYWORDS[sport]);
}

/** Atletprofil i Profil: de tal, der betyder noget for brugerens valgte sport(er). */
export function AthleteCard() {
  const t = tr.athlete;
  const { sports } = useProfile();
  const { loadRange, revision } = useTraining();
  const { records, activities } = useRecords();
  const [workouts, setWorkouts] = useState<WorkoutEntry[]>([]);
  const today = todayKey();

  useEffect(() => {
    if (sports.length === 0) return;
    loadRange(daysAgo(today, 90), today).then(setWorkouts).catch(() => undefined);
  }, [sports.length, loadRange, revision, today]);

  if (sports.length === 0) return null;

  const label = (s: AthleteStat): { value: string; label: string } => {
    switch (s.kind) {
      case 'record':
        return { value: formatRecord(s.record), label: tr.records.names[s.key] };
      case 'km30':
        return {
          value: `${new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 }).format(s.meters / 1000)} ${tr.gps.km}`,
          label: t.km30,
        };
      case 'sessions30':
        return { value: String(s.count), label: t.sessions30 };
      case 'minutes30':
        return { value: formatNumber(s.minutes), label: t.minutes30 };
      case 'lift':
        return { value: `${formatNumber(s.kg)} kg`, label: s.name };
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.titleRow}>
        <Icon name="trophy" size={18} />
        <Text style={styles.title} accessibilityRole="header">
          {t.title}
        </Text>
      </View>
      {sports.map((sport) => {
        const stats = athleteStats({ sport, today, workouts, activities, records, names: sportNames(sport) });
        return (
          <View key={sport} style={styles.sport}>
            <View style={styles.sportHead}>
              <View style={styles.icon}>
                <Icon name={ICONS[sport]} size={18} />
              </View>
              <Text style={styles.sportName}>{tr.sports.names[sport]}</Text>
            </View>
            {stats.length > 0 ? (
              <View style={styles.grid}>
                {stats.map((s, i) => {
                  const l = label(s);
                  return (
                    <View key={i} style={styles.tile}>
                      <Text style={styles.value}>{l.value}</Text>
                      <Text style={styles.label} numberOfLines={2}>
                        {l.label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            ) : (
              <Text style={styles.empty}>{t.empty[sport]}</Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { fontSize: 17, fontWeight: '700' },
  sport: { gap: 10 },
  sportHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  icon: { width: 34, height: 34, borderRadius: 11, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center' },
  sportName: { fontSize: 15, fontWeight: '700' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: { flexBasis: '47%', flexGrow: 1, backgroundColor: colors.mint, borderRadius: radius.sm, padding: 12, gap: 2 },
  value: { fontSize: 20, fontWeight: '800' },
  label: { fontSize: 12, color: colors.textMuted },
  empty: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
});
