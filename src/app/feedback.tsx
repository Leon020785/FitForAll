import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { AiAvatar } from '@/components/AiAvatar';
import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { pickModel, sendChat } from '@/lib/ai/chat';
import { getAiConnection, type AiConnection } from '@/lib/ai/key-store';
import { deviceInfo } from '@/lib/device-info';
import { buildFeedbackPrompt, deviceBlock, FEEDBACK_KINDS, mailtoUrl, SUPPORT_EMAIL, type FeedbackKind } from '@/lib/feedback';

/**
 * Hjælp og feedback: rapportér en fejl, giv en idé, eller (træner) skriv et ønske.
 * Din AI kan hjælpe med at skrive det klart. Beskeden sendes fra din egen mail – du ser alt først.
 */
export default function FeedbackScreen() {
  const t = tr.feedback;
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [text, setText] = useState('');
  const [connection, setConnection] = useState<AiConnection | null>(null);
  const [helping, setHelping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mailFailed, setMailFailed] = useState(false);

  useFocusEffect(
    useCallback(() => {
      getAiConnection().then(setConnection).catch(() => setConnection(null));
    }, []),
  );

  const improve = async () => {
    if (!connection || text.trim() === '') return;
    setHelping(true);
    setError(null);
    try {
      const model = await pickModel(connection.provider, connection.apiKey);
      const reply = await sendChat(connection.provider, connection.apiKey, model, buildFeedbackPrompt(kind), [
        { role: 'user', content: text.trim() },
      ]);
      if (reply.trim()) setText(reply.trim());
    } catch {
      setError(t.aiFailed);
    } finally {
      setHelping(false);
    }
  };

  const send = async () => {
    const body = `${text.trim()}\n\n${deviceBlock(deviceInfo())}`;
    const url = mailtoUrl(t.subjects[kind], body);
    try {
      await Linking.openURL(url);
      setMailFailed(false);
    } catch {
      setMailFailed(true);
    }
  };

  return (
    <Screen title={t.title} back backFallback="/profile" withTabBar={false}>
      <Text style={styles.intro}>{t.intro}</Text>

      <View style={styles.kinds} accessibilityRole="radiogroup">
        {FEEDBACK_KINDS.map((k) => (
          <Pressable
            key={k}
            onPress={() => setKind(k)}
            accessibilityRole="radio"
            accessibilityState={{ checked: kind === k }}
            style={[styles.kind, kind === k && styles.kindOn]}
          >
            <Icon name={k} size={18} color={kind === k ? '#FFFFFF' : colors.accentDark} />
            <Text style={[styles.kindText, kind === k && styles.kindTextOn]}>{t.kinds[k]}</Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t.placeholders[kind]}
        placeholderTextColor={colors.textMuted}
        multiline
        textAlignVertical="top"
        accessibilityLabel={t.kinds[kind]}
        style={styles.input}
        maxLength={3000}
      />

      {connection ? (
        <Pressable
          onPress={improve}
          disabled={helping || text.trim() === ''}
          accessibilityRole="button"
          accessibilityState={{ busy: helping, disabled: helping || text.trim() === '' }}
          style={[styles.aiButton, (helping || text.trim() === '') && styles.disabled]}
        >
          {helping ? <ActivityIndicator color={colors.accentDark} /> : <AiAvatar size={28} />}
          <Text style={styles.aiText}>{helping ? t.aiWorking : t.aiHelp}</Text>
        </Pressable>
      ) : (
        <Text style={styles.small}>{t.noAi}</Text>
      )}
      {error && <Text style={styles.small}>{error}</Text>}

      <Button label={t.send} variant="dark" onPress={send} disabled={text.trim() === ''} />
      {mailFailed && (
        <Text style={styles.small} selectable>
          {t.noMail(SUPPORT_EMAIL)}
        </Text>
      )}

      <View style={styles.box}>
        <Text style={styles.boxTitle}>{t.whatTitle}</Text>
        <Text style={styles.small}>{t.what}</Text>
        <Text style={styles.small} selectable>
          {t.direct(SUPPORT_EMAIL)}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  kind: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', backgroundColor: colors.card },
  kindOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  kindText: { fontSize: 14, fontWeight: '600', color: colors.text },
  kindTextOn: { color: '#FFFFFF' },
  input: {
    minHeight: 160,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    padding: 14,
    fontSize: 16,
    lineHeight: 22,
    color: colors.text,
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: MIN_TOUCH,
    paddingHorizontal: 14,
    borderRadius: 14,
    backgroundColor: colors.lavender,
  },
  aiText: { fontSize: 15, fontWeight: '600', color: colors.accentDark },
  disabled: { opacity: 0.5 },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  box: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  boxTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
});
