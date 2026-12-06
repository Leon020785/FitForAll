import { Link } from 'expo-router';
import { Pressable, StyleSheet, Switch, TextInput, View } from 'react-native';

import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useShareSettings } from '@/hooks/useShareSettings';
import { tr } from '@/i18n';

/** "Træner og klient": ét sted til navn, træner-rolle, indsæt kode, send rapport og mine klienter. */
export default function CoachingScreen() {
  const t = tr.share;
  const [settings, update] = useShareSettings();
  if (!settings) return null;

  return (
    <Screen title={t.hubTitle} back backFallback="/profile" withTabBar={false}>
      <Text style={styles.hint}>{t.hubHint}</Text>

      <View style={styles.card}>
        <Text style={styles.label}>{t.myName}</Text>
        <TextInput
          value={settings.myName}
          onChangeText={(myName) => update({ myName })}
          placeholder={t.namePlaceholder}
          placeholderTextColor={colors.textMuted}
          maxLength={40}
          accessibilityLabel={t.myName}
          style={styles.input}
        />
        <Text style={styles.small}>{t.myNameHint}</Text>
        <View style={styles.switchRow}>
          <View style={styles.flex}>
            <Text style={styles.label}>{t.iAmTrainer}</Text>
            <Text style={styles.small}>{t.iAmTrainerHint}</Text>
          </View>
          <Switch
            value={settings.isTrainer}
            onValueChange={(isTrainer) => update({ isTrainer })}
            trackColor={{ true: colors.accent }}
            accessibilityLabel={t.iAmTrainer}
          />
        </View>
      </View>

      <Action href="/import" title={t.importCode} hint={t.importHint} color={colors.mint} />
      <Action href="/share-report" title={t.sendReport} hint={t.sendReportHint} color={colors.lavender} />
      <Action href="/contact-trainer" title={tr.contact.title} hint={tr.contact.hint} color={colors.rose} />
      <Action href="/share-health" title={tr.health.title} hint={tr.health.hubHint} color={colors.card} />
      {settings.isTrainer && <Action href="/clients" title={t.myClients} hint={t.trainerIdeasHint} color={colors.peach} />}
      {settings.isTrainer && <Action href="/share-plan" title={t.sharePlan} hint={t.notePlaceholder} color={colors.sky} />}

      <Text style={styles.small}>{t.privacy}</Text>
    </Screen>
  );
}

function Action({ href, title, hint, color }: { href: '/import' | '/share-report' | '/clients' | '/share-plan' | '/contact-trainer' | '/share-health'; title: string; hint: string; color: string }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={title} style={StyleSheet.flatten([styles.action, { backgroundColor: color }])}>
        <View style={styles.flex}>
          <Text style={styles.actionTitle}>{title}</Text>
          <Text style={styles.small}>{hint}</Text>
        </View>
        <Text style={styles.chevron}>›</Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  hint: { fontSize: 15, lineHeight: 22, color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  input: {
    minHeight: MIN_TOUCH + 4,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    paddingHorizontal: 14,
    fontSize: 16,
    color: colors.text,
  },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.sm },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  action: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, borderRadius: radius.md, padding: spacing.md, minHeight: 72 },
  actionTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  chevron: { fontSize: 26, fontWeight: '600', color: colors.accentDark },
});
