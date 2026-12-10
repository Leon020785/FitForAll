import { Link, type Href } from 'expo-router';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { SectionHero } from '@/components/SectionHero';
import { SentHistory } from '@/components/SentHistory';
import { WhyTrainerCard } from '@/components/WhyTrainerCard';
import { SECTION_PHOTOS } from '@/constants/photos';
import { Text } from '@/components/ui/Text';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useShareSettings } from '@/hooks/useShareSettings';
import { tr } from '@/i18n';

/**
 * "Din træner" (klient-siden): navn, træner-rolle, indsæt kode, send rapport (med billeder og PDF),
 * skriv til træneren og del sundhedsdokument. Vises i Coach-fanen og på /coaching.
 */
export function TrainerHub() {
  const t = tr.share;
  const [settings, update] = useShareSettings();
  if (!settings) return null;

  return (
    <>
      <SectionHero
        photo={settings.isTrainer ? SECTION_PHOTOS.trainer : SECTION_PHOTOS.client}
        eyebrow={tr.whyTrainer.heroEyebrow}
        title={settings.isTrainer ? tr.whyTrainer.heroTrainer : tr.whyTrainer.heroClient}
      />
      <Text style={styles.hint}>{t.hubHint}</Text>
      <WhyTrainerCard isTrainer={settings.isTrainer} />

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
          <ToggleSwitch value={settings.isTrainer} onChange={(isTrainer) => update({ isTrainer })} label={tr.share.iAmTrainer} />
        </View>
      </View>

      <Action href="/import" title={t.importCode} hint={t.importHint} color={colors.mint} />
      <Action href="/share-report" title={t.sendReport} hint={t.sendReportHint} color={colors.lavender} />
      <Action href={{ pathname: '/photos', params: { owner: 'mine' } }} title={tr.gallery.mineTitle} hint={tr.gallery.mineHint} color={colors.sky} />
      <Action href="/contact-trainer" title={tr.contact.title} hint={tr.contact.hint} color={colors.rose} />
      <Action href="/share-health" title={tr.health.title} hint={tr.health.hubHint} color={colors.card} />

      {settings.isTrainer && (
        <Action href={{ pathname: '/coach', params: { view: 'clients' } }} title={t.myClients} hint={t.trainerIdeasHint} color={colors.peach} />
      )}
      {settings.isTrainer && <Action href="/share-plan" title={t.sharePlan} hint={t.notePlaceholder} color={colors.sky} />}

      <SentHistory kinds={['report', 'pdf', 'photo', 'health', 'message']} title={tr.sentHistory.titleClient} />

      <Text style={styles.small}>{t.privacy}</Text>
    </>
  );
}

function Action({ href, title, hint, color }: { href: Href; title: string; hint: string; color: string }) {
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
