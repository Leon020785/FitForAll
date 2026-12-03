import { Link, Stack, useLocalSearchParams } from 'expo-router';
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
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { da } from '@/i18n/da';
import { ChatError, pickModel, sendChat, type ChatErrorCode, type ChatMessage } from '@/lib/ai/chat';
import { buildCoachSystemPrompt } from '@/lib/ai/coach-prompt';
import { buildPlanChatInstruction, parsePlanChatReply } from '@/lib/ai/plan-chat';
import { getAiConnection, type AiConnection } from '@/lib/ai/key-store';
import { PROVIDERS } from '@/lib/ai/providers';
import { calculateTdee } from '@/lib/energy';
import { roundKcal } from '@/lib/format';
import { validateProfile } from '@/lib/profile-validation';

const t = da.coach;

/** En besked i chatten. planUpdated = coachen har lavet eller ændret kostplanen. */
type UiMessage = ChatMessage & { planUpdated?: boolean };

/**
 * Chat med AI-coachen (US-10). Med ?mode=plan bygger og ændrer coachen
 * dagens kostplan gennem samtalen (US-11, US-12).
 */
export default function CoachScreen() {
  const { mode } = useLocalSearchParams<{ mode?: string }>();
  const planMode = mode === 'plan';
  const { values, activity, diet } = useProfile();
  const { level } = useDetailLevel();
  const { plan, selected, setPlan } = useMealPlan();

  const [connection, setConnection] = useState<AiConnection | null | undefined>(undefined);
  const [model, setModel] = useState<string | null>(null);
  const [messages, setMessages] = useState<UiMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<ChatErrorCode | null>(null);
  const listRef = useRef<FlatList<UiMessage>>(null);

  useEffect(() => {
    getAiConnection().then(setConnection);
  }, []);

  const send = async () => {
    const text = input.trim();
    if (!text || !connection) return;

    const history: UiMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(history);
    setInput('');
    setSending(true);
    setError(null);

    try {
      const chosenModel = model ?? (await pickModel(connection.provider, connection.apiKey));
      setModel(chosenModel);

      const profile = validateProfile(values);
      const targetKcal = profile.ok ? roundKcal(calculateTdee(profile.body, activity)) : null;
      let system = buildCoachSystemPrompt({
        body: profile.ok ? profile.body : null,
        activity,
        diet,
        detailLevel: level,
        mealPlan: plan ? { plan, selected } : null,
      });
      if (planMode && targetKcal) system += '\n' + buildPlanChatInstruction(targetKcal, diet);

      // Kun rolle og tekst sendes til AI'en – ikke appens egne felter.
      const apiMessages: ChatMessage[] = history.map(({ role, content }) => ({ role, content }));
      const reply = await sendChat(
        connection.provider,
        connection.apiKey,
        chosenModel,
        system,
        apiMessages,
        planMode ? { json: true, maxTokens: 6000 } : {},
      );

      if (planMode && targetKcal) {
        const { reply: text, parsed } = parsePlanChatReply(reply, targetKcal, diet);
        if (parsed) setPlan(parsed.plan);
        setMessages([
          ...history,
          { role: 'assistant', content: text || t.planUpdated, planUpdated: parsed !== null },
        ]);
      } else {
        setMessages([...history, { role: 'assistant', content: reply }]);
      }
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

  if (planMode && !validateProfile(values).ok) {
    return (
      <View style={[styles.screen, styles.empty]}>
        <Stack.Screen options={{ title: t.planTitle }} />
        <Text style={styles.emptyText}>{da.plan.needProfile}</Text>
        <Link href="/" asChild>
          <Pressable accessibilityRole="button" style={styles.sendButton}>
            <Text style={styles.sendText}>{da.plan.goToProfile}</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  const providerLabel = PROVIDERS[connection.provider].label;

  return (
    <>
      <Stack.Screen options={{ title: planMode ? t.planTitle : t.title }} />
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
          ListHeaderComponent={<Text style={styles.via}>{t.via(providerLabel)}</Text>}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          ListEmptyComponent={<Text style={styles.emptyText}>{planMode ? t.planWelcome : t.welcome}</Text>}
          renderItem={({ item }) => (
            <View style={[styles.bubble, item.role === 'user' ? styles.userBubble : styles.coachBubble]}>
              <Text style={[styles.bubbleText, item.role === 'user' && styles.userText]}>
                {item.content}
              </Text>
              {item.planUpdated && (
                <Link href="/plan" asChild>
                  <Pressable accessibilityRole="button" style={styles.planCard}>
                    <Text style={styles.planCardTitle}>{t.planReady}</Text>
                    <Text style={styles.planCardLink}>{t.seePlan} →</Text>
                  </Pressable>
                </Link>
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
  via: {
    alignSelf: 'center',
    marginBottom: spacing.sm,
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
  planCard: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: 14,
    backgroundColor: colors.accentTint,
    borderWidth: 1.5,
    borderColor: colors.accent,
    gap: 2,
  },
  planCardTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  planCardLink: { fontSize: 15, fontWeight: '600', color: '#155C3B' },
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
