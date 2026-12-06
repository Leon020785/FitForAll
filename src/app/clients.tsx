import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, pastels, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { loadClients, type Client } from '@/lib/share/clients';
import type { ClientReport } from '@/lib/share/report';

/** Tal til oversigten – fra aktivitet, eller regnet ud fra træningslisten, hvis kun den er delt. */
export function reportTotals(r: ClientReport): { sessions: number; minutes: number; kcal: number } | null {
  if (r.activity) return { sessions: r.activity.sessions, minutes: r.activity.minutes, kcal: r.activity.kcal };
  if (r.training)
    return {
      sessions: r.training.workouts.length,
      minutes: r.training.workouts.reduce((s, w) => s + w.minutes, 0),
      kcal: r.training.workouts.reduce((s, w) => s + (w.kcal ?? 0), 0),
    };
  return null;
}

/** "Mine klienter": alle klienter, træneren har fået rapporter fra – med seneste tal. */
export default function ClientsScreen() {
  const t = tr.share;
  const [clients, setClients] = useState<Client[] | null>(null);
  useFocusEffect(
    useCallback(() => {
      loadClients().then(setClients);
    }, []),
  );

  return (
    <Screen title={t.clientsTitle} back backFallback="/coaching" withTabBar={false}>
      <Link href="/import" asChild>
        <Button label={t.addReport} variant="outline" />
      </Link>

      {clients?.length === 0 && <Text style={styles.text}>{t.noClients}</Text>}

      {clients?.map((c, i) => {
        const latest = c.reports[0];
        const totals = reportTotals(latest);
        const previous = c.reports[1] ? reportTotals(c.reports[1]) : null;
        const diff = totals && previous ? totals.minutes - previous.minutes : null;
        return (
          <Link key={c.clientId} href={{ pathname: '/client', params: { id: c.clientId } }} asChild>
            <Pressable accessibilityRole="button" style={StyleSheet.flatten([styles.card, { backgroundColor: pastels[i % pastels.length] }])}>
              <View style={styles.head}>
                <Text style={styles.name}>{c.name}</Text>
                <Text style={styles.chevron}>›</Text>
              </View>
              <Text style={styles.small}>
                {t.lastReport(latest.createdDate)} · {t.periodDays(latest.days)}
              </Text>
              {totals && (
                <Text style={styles.text}>
                  {t.clientLine(totals.sessions, totals.minutes, Math.round(totals.kcal))}
                </Text>
              )}
              {diff !== null && diff !== 0 && (
                <Text style={[styles.small, diff > 0 ? styles.up : styles.down]}>
                  {diff > 0 ? '▲' : '▼'} {Math.abs(diff)} min {t.vsLast}
                </Text>
              )}
              {latest.sports && latest.sports.length > 0 && (
                <View style={styles.chips}>
                  {latest.sports.map((s) => (
                    <View key={s} style={styles.chip}>
                      <Text style={styles.chipText}>{tr.sports.names[s]}</Text>
                    </View>
                  ))}
                </View>
              )}
            </Pressable>
          </Link>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  small: { fontSize: 13, color: colors.textMuted },
  card: { borderRadius: radius.md, padding: spacing.md, gap: 4 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  chevron: { fontSize: 24, color: colors.accentDark },
  up: { color: colors.green, fontWeight: '600' },
  down: { color: colors.error, fontWeight: '600' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 },
  chip: { backgroundColor: colors.card, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  chipText: { fontSize: 12, fontWeight: '600', color: colors.text },
});
