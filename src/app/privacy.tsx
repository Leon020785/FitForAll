import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { CostBox } from '@/components/CostBox';
import { LinkText } from '@/components/LinkText';
import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { deleteAiConnection, getAiConnection, type AiConnection } from '@/lib/ai/key-store';
import { PROVIDERS } from '@/lib/ai/providers';
import { deleteAllData, markPrivacySeen } from '@/lib/privacy';
import { useMarkFeature } from '@/hooks/useDiscover';

/** Verificeret mod OpenAIs egen guide til spend limits. */
const OPENAI_LIMITS_URL = 'https://platform.openai.com/settings/organization/limits';

/**
 * "Sikkerhed og privatliv": vises én gang i starten (intro=1) og kan altid
 * åbnes igen fra Profil. Forklarer i almindeligt sprog, hvad der sker med data.
 */
export default function PrivacyScreen() {
  useMarkFeature('privacy');
  const t = tr.privacy;
  const { intro } = useLocalSearchParams<{ intro?: string }>();
  const isIntro = intro === '1';
  const [connection, setConnection] = useState<AiConnection | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getAiConnection().then(setConnection);
  }, []);

  const done = () => {
    markPrivacySeen();
    router.replace('/');
  };

  const removeKey = () =>
    Alert.alert(t.removeKey, t.removeKeyConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.removeKey,
        style: 'destructive',
        onPress: async () => {
          await deleteAiConnection();
          setConnection(null);
          setStatus(t.keyRemoved);
        },
      },
    ]);

  const deleteAll = () =>
    Alert.alert(t.deleteTitle, t.deleteText, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.deleteYes,
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          try {
            await deleteAllData();
            router.replace('/onboarding');
          } catch {
            setBusy(false);
            setStatus(t.deleteFailed);
          }
        },
      },
    ]);

  return (
    <Screen title={t.title} back={!isIntro} backFallback="/profile" withTabBar={false}>
      <View style={styles.hero}>
        <View style={styles.tagRow}>
          <Icon name="lock" size={13} />
          <Text style={styles.tag}>{t.tag}</Text>
        </View>
        <Text style={styles.summary}>{t.summary}</Text>
      </View>

      {t.items.map((item) => (
        <View key={item.title} style={styles.item}>
          <View style={styles.icon}>
            <Icon name={item.icon as IconName} size={22} />
          </View>
          <View style={styles.flex}>
            <Text style={styles.itemTitle} accessibilityRole="header">
              {item.title}
            </Text>
            <Text style={styles.itemText}>{item.text}</Text>
          </View>
        </View>
      ))}
      <LinkText text={t.policies} style={styles.policies} />

      <CostBox />

      <View style={styles.limit}>
        <Text style={styles.itemTitle}>{t.limitTitle}</Text>
        <Text style={styles.itemText}>{t.limitText}</Text>
        <Button label={t.limitOpenai} variant="light" onPress={() => WebBrowser.openBrowserAsync(OPENAI_LIMITS_URL)} />
        <Button
          label={t.limitAnthropic}
          variant="light"
          onPress={() => WebBrowser.openBrowserAsync(PROVIDERS.anthropic.guide.accountUrl)}
        />
      </View>

      {isIntro ? (
        <Button label={t.understood} onPress={done} />
      ) : (
        <View style={styles.controls}>
          <Text style={styles.itemTitle} accessibilityRole="header">
            {t.controlsTitle}
          </Text>
          <Text style={styles.itemText}>
            {connection ? `${t.aiNow}${PROVIDERS[connection.provider].label} (${PROVIDERS[connection.provider].company})` : t.noAi}
          </Text>
          {connection && <Button label={t.removeKey} variant="outline" onPress={removeKey} />}
          <Button label={t.deleteAll} variant="danger" onPress={deleteAll} loading={busy} />
          <Text style={styles.note}>{t.deleteNote}</Text>
          {status && (
            <Text style={styles.status} accessibilityLiveRegion="polite">
              {status}
            </Text>
          )}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  hero: { backgroundColor: colors.lavender, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  tag: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, color: colors.accentDark },
  summary: { fontSize: 16, lineHeight: 24, fontWeight: '600', color: colors.text },
  item: { flexDirection: 'row', gap: 12, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  icon: { width: 28, alignItems: 'center', paddingTop: 2 },
  tagRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  itemText: { fontSize: 14, lineHeight: 21, color: colors.textMuted },
  policies: { fontSize: 13, lineHeight: 20, color: colors.textMuted },
  limit: { backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  controls: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  note: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
  status: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
});
