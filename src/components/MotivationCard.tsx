import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { dayOfYear, pickMotivation } from '@/lib/motivation';

/** "Dagens motivation" på I dag: en kort, venlig besked, der passer til dagen. */
export function MotivationCard({ streak, trainedToday }: { streak: number; trainedToday: boolean }) {
  const t = tr.motivation;
  const now = new Date();
  const m = pickMotivation({
    hour: now.getHours(),
    streak,
    trainedToday,
    dayOfYear: dayOfYear(now),
    morningCount: t.morning.length,
    generalCount: t.general.length,
  });
  const text =
    m.kind === 'trained' ? t.trained : m.kind === 'streak' ? t.streak(m.days) : m.kind === 'morning' ? t.morning[m.index] : t.general[m.index];
  return (
    <LinearGradient colors={[colors.motivationStart, colors.motivationEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.card}>
      <View style={styles.icon}>
        <Icon name={m.kind === 'trained' ? 'trophy' : m.kind === 'streak' ? 'flame' : 'sparkles'} size={20} color={colors.accentDark} />
      </View>
      <View style={styles.flex}>
        <Text style={styles.eyebrow}>{t.eyebrow}</Text>
        <Text style={styles.text}>{text}</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', borderRadius: radius.md, padding: spacing.md },
  icon: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1, gap: 2 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 0.8, color: colors.accentDark },
  text: { fontSize: 15, lineHeight: 21, color: colors.text },
});
