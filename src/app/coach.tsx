import { Link, Stack } from 'expo-router';
import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { colors, MIN_TOUCH, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useProfile } from '@/context/ProfileContext';
import { da } from '@/i18n/da';
import { ChatError, pickModel, sendChat, type ChatErrorCode, type ChatMessage } from '@/lib/ai/chat';
import { buildCoachSystemPrompt } from '@/lib/ai/coach-prompt';
import { getAiConnection, type AiConnection } from '@/lib/ai/key-store';
import { cleanForSpeech } from '@/lib/ai/speech-text';
import { PROVIDERS } from '@/lib/ai/providers';
import { validateProfile } from '@/lib/profile-validation';

const t = da.coach;

/** Chat med AI-coachen (US-10). Historikken ligger kun i hukommelsen indtil videre. */
export default function CoachScreen() {
  const { values, activity, diet } = useProfile();
  const { level } = useDetailLevel();

  const [connection, setConnection] = useState<AiConnection | null | undefined>(undefined);
  const [model, setModel] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ChatErrorCode | null>(null);
  const [speakReplies, setSpeakReplies] = useState(true);
  const listRef = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    getAiConnection().then(setConnection);
    // Stop oplæsning, når man forlader chatten.
    return () => {
      Speech.stop();
    };
  }, []);

  const speak = (text: string) => {
    Speech.stop();
    Speech.speak(cleanForSpeech(text), { language: 'da-DK' });
  };

  const toggleSpeech = () => {
    if (speakReplies) Speech.stop();
    setSpeakReplies((v) => !v);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || !connection) return;

    const history: ChatMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(history);
    setInput('');
    Speech.stop();
    setSending(true);
    setError(null);

    try {
      const chosenModel = model ?? (await pickModel(connection.provider, connection.apiKey));
      setModel(chosenModel);

      const profile = validateProfile(values);
      const system = buildCoachSystemPrompt({
        body: profile.ok ? profile.body : null,
        activity,
        diet,
        detailLevel: level,
      });
      const reply = await sendChat(connection.provider, connection.apiKey, chosenModel, system, history);
      setMessages([...history, { role: 'assistant', content: reply }]);
      if (speakReplies) speak(reply);
    } catch (e) {
      setError(e instanceof ChatError ? e.code : 'unknown');
    } finally {
      setSending(false);
    }
  };

  if (connection === undefined) {
    return <ActivityIndicator style={styles.center} accessibilityLabel={da.ai.loading} />;
  }

  if (connection === null) {
    return (
      <View style={[styles.screen, styles.empty]}>
        <Stack.Screen options={{ title: t.title }} />
        <Text style={styles.emptyText}>{t.notConnected}</Text>
        <Link href="/ai" asChild>
          <Pressable accessibilityRole="button" style={styles.sendButton}>
            <Text style={styles.sendText}>{da.ai.openButton}</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  const providerLabel = PROVIDERS[connection.provider].label;

  return (
    <>
      <Stack.Screen options={{ title: t.title }} />
      <KeyboardAvoidingView
        style={styles.screen}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
      >
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={styles.list}
          // iOS: skub indholdet ned under titellinjen, ligesom på forsiden
          contentInsetAdjustmentBehavior="automatic"
          ListHeaderComponent={
            <View style={styles.topRow}>
              <Text style={styles.via}>{t.via(providerLabel)}</Text>
              <Pressable
                onPress={toggleSpeech}
                accessibilityRole="switch"
                accessibilityState={{ checked: speakReplies }}
                accessibilityLabel={t.speakToggle}
                style={[styles.speakToggle, speakReplies && styles.speakToggleOn]}
              >
                <Text style={[styles.speakToggleText, speakReplies && styles.speakToggleTextOn]}>
                  {speakReplies ? t.speakOn : t.speakOff}
                </Text>
              </Pressable>
            </View>
          }
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<Text style={styles.emptyText}>{t.welcome}</Text>}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.coachBubble]}>
              <Text style={[styles.bubbleText, item.role === 'user' && styles.userText]}>
                {item.content}
              </Text>
              {item.role === 'assistant' && (
                <Pressable
                  onPress={() => speak(item.content)}
                  accessibilityRole="button"
                  accessibilityLabel={t.readAloud}
                  style={styles.readAloud}
                >
                  <Text style={styles.readAloudText}>🔊 {t.readAloud}</Text>
                </Pressable>
              )}
            </View>
          )}
          ListFooterComponent={
            <>
              {sending && <ActivityIndicator style={styles.thinking} accessibilityLabel={t.thinking} />}
              {error && (
                <Text style={styles.error} accessibilityLiveRegion="polite">
                  {t.errors[error]}
                </Text>
              )}
            </>
          }
        />

        <View style={styles.inputRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t.placeholder}
            multiline
            accessibilityLabel={t.placeholder}
            style={styles.input}
          />
          <Pressable
            onPress={send}
            disabled={sending || input.trim() === ''}
            accessibilityRole="button"
            accessibilityLabel={t.send}
            style={[styles.sendButton, (sending || input.trim() === '') && styles.disabled]}
          >
            <Text style={styles.sendText}>{t.send}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  empty: { padding: spacing.lg, gap: spacing.md, justifyContent: 'center' },
  emptyText: { fontSize: 16, lineHeight: 23, color: colors.textMuted, textAlign: 'center' },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  speakToggle: {
    minHeight: MIN_TOUCH,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#C9CEC6',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  speakToggleOn: { borderColor: colors.accent, backgroundColor: colors.accentTint },
  speakToggleText: { fontSize: 14, color: colors.textMuted },
  speakToggleTextOn: { fontWeight: '600', color: '#155C3B' },
  readAloud: { minHeight: MIN_TOUCH, justifyContent: 'center', marginTop: spacing.xs },
  readAloudText: { fontSize: 14, fontWeight: '600', color: colors.accent },
  via: {
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.accentTint,
    color: '#155C3B',
    fontSize: 13,
    fontWeight: '600',
  },
  list: { padding: spacing.md, gap: spacing.sm, flexGrow: 1 },
  bubble: { maxWidth: '85%', padding: 12, borderRadius: 18 },
  userBubble: { alignSelf: 'flex-end', backgroundColor: colors.accent, borderBottomRightRadius: 4 },
  coachBubble: {
    alignSelf: 'flex-start',
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    borderBottomLeftRadius: 4,
  },
  bubbleText: { fontSize: 16, lineHeight: 22, color: colors.text },
  userText: { color: '#FFFFFF' },
  thinking: { alignSelf: 'flex-start', margin: spacing.sm },
  error: { fontSize: 15, color: '#B42318', marginTop: spacing.sm },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    padding: spacing.sm,
    paddingBottom: spacing.lg,
    backgroundColor: colors.card,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderWidth: 1.5,
    borderColor: '#C9CEC6',
    borderRadius: 24,
    paddingHorizontal: spacing.md,
    paddingTop: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
  },
  sendButton: {
    minHeight: MIN_TOUCH + 4,
    paddingHorizontal: spacing.md,
    borderRadius: 24,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  disabled: { opacity: 0.5 },
});
