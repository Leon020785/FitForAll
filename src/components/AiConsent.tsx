import { StyleSheet, View } from 'react-native';

import { CheckRow } from '@/components/ui/CheckRow';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { PROVIDERS, type AiProvider } from '@/lib/ai/providers';

/** "OpenAI (ChatGPT)" – firmaet, data faktisk sendes til, og produktet, brugeren kender. */
export function providerName(provider: AiProvider): string {
  const p = PROVIDERS[provider];
  return `${p.company} (${p.label})`;
}

/**
 * Samtykke før data sendes til AI-udbyderen (Apple 5.1.2(i)): hvad sendes, til hvem,
 * hvad sendes aldrig, og et flueben, brugeren selv skal sætte.
 */
/** parent: brugeren er 15–17 – så skal en forælder eller værge også sætte sit flueben. */
export function AiConsent({
  provider,
  on,
  onToggle,
  parent,
}: {
  provider: AiProvider;
  on: boolean;
  onToggle: () => void;
  parent?: { on: boolean; onToggle: () => void };
}) {
  const t = tr.aiConsent;
  const who = providerName(provider);
  return (
    <View style={styles.box}>
      <Text style={styles.title} accessibilityRole="header">
        {t.title}
      </Text>
      <Text style={styles.body}>{t.intro(who)}</Text>
      <View style={styles.list}>
        {t.sends.map((line) => (
          <View key={line} style={styles.item}>
            <Text style={styles.bullet}>•</Text>
            <Text style={styles.itemText}>{line}</Text>
          </View>
        ))}
      </View>
      <Text style={styles.subTitle}>{t.neverTitle}</Text>
      <Text style={styles.body}>{t.never}</Text>
      <Text style={styles.small}>{t.policy(PROVIDERS[provider].company)}</Text>
      <Text style={styles.small}>{t.withdraw}</Text>
      {parent && <Text style={styles.body}>{tr.youth.teenConsent}</Text>}
      <CheckRow label={t.check(who)} on={on} onPress={onToggle} />
      {parent && <CheckRow label={tr.youth.parentCheck(who)} on={parent.on} onPress={parent.onToggle} />}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.accentTint, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 17, fontWeight: '700', color: colors.text },
  subTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  body: { fontSize: 15, lineHeight: 22, color: colors.text },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  list: { gap: 6 },
  item: { flexDirection: 'row', gap: spacing.sm },
  bullet: { fontSize: 15, lineHeight: 22, color: colors.accentDark, fontWeight: '700' },
  itemText: { flex: 1, fontSize: 15, lineHeight: 22, color: colors.text },
});
