import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';

import { colors, MIN_TOUCH, spacing, fonts } from '@/constants/theme';
import { da } from '@/i18n/da';
import {
  deleteAiConnection,
  getAiConnection,
  maskApiKey,
  saveAiConnection,
  type AiConnection,
} from '@/lib/ai/key-store';
import {
  cleanApiKey,
  PROVIDERS,
  verifyApiKey,
  type AiProvider,
  type VerifyResult,
} from '@/lib/ai/providers';

const t = da.ai;
const PROVIDER_LIST = Object.keys(PROVIDERS) as AiProvider[];

/** Forbind egen ChatGPT eller Claude (US-09). */
export default function AiScreen() {
  const [connection, setConnection] = useState<AiConnection | null>(null);
  const [loading, setLoading] = useState(true);
  const [provider, setProvider] = useState<AiProvider>('openai');
  const [keyInput, setKeyInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);

  useEffect(() => {
    getAiConnection()
      .then(setConnection)
      .finally(() => setLoading(false));
  }, []);

  const connect = async () => {
    const apiKey = cleanApiKey(keyInput);
    setChecking(true);
    setResult(null);
    const verdict = await verifyApiKey(provider, apiKey);
    setResult(verdict);
    if (verdict === 'valid') {
      const newConnection = { provider, apiKey };
      await saveAiConnection(newConnection);
      setConnection(newConnection);
      setKeyInput('');
    }
    setChecking(false);
  };

  const disconnect = async () => {
    await deleteAiConnection();
    setConnection(null);
    setResult(null);
  };

  if (loading) {
    return <ActivityIndicator style={styles.center} accessibilityLabel={t.loading} />;
  }

  return (
    <Screen title={t.title} back backFallback="/profile" withTabBar={false}>
        <Text style={styles.intro}>{t.intro}</Text>

        <View style={styles.securityBox}>
          <Text style={styles.securityTitle}>{t.securityTitle}</Text>
          <Text style={styles.body}>{t.securityText}</Text>
        </View>

        {connection ? (
          <View style={styles.card}>
            <Text style={styles.connectedTitle}>
              {t.connectedTo(PROVIDERS[connection.provider].label)}
            </Text>
            <Text style={styles.body}>{t.keyEnding(maskApiKey(connection.apiKey))}</Text>
            <Pressable onPress={disconnect} accessibilityRole="button" style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>{t.disconnect}</Text>
            </Pressable>
            <Button
              label={t.done}
              onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
            />
          </View>
        ) : (
          <>
            <View style={styles.providerRow} accessibilityRole="radiogroup">
              {PROVIDER_LIST.map((p) => {
                const selected = p === provider;
                return (
                  <Pressable
                    key={p}
                    onPress={() => setProvider(p)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={[styles.providerCard, selected && styles.providerSelected]}
                  >
                    <Text style={styles.providerName}>{PROVIDERS[p].label}</Text>
                    <Text style={styles.providerCompany}>{PROVIDERS[p].company}</Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.field}>
              <Text style={styles.label} nativeID="key-label">
                {t.keyLabel}
              </Text>
              <TextInput
                value={keyInput}
                onChangeText={setKeyInput}
                placeholder={`${PROVIDERS[provider].keyPrefix}…`}
                secureTextEntry
                autoCapitalize="none"
                autoCorrect={false}
                accessibilityLabelledBy="key-label"
                style={styles.input}
              />
            </View>

            {result && result !== 'valid' && (
              <Text style={styles.error} accessibilityLiveRegion="polite">
                {t.errors[result]}
              </Text>
            )}

            <Pressable
              onPress={connect}
              disabled={checking || keyInput.trim() === ''}
              accessibilityRole="button"
              style={[styles.primaryButton, (checking || keyInput.trim() === '') && styles.disabled]}
            >
              {checking ? (
                <ActivityIndicator color="#FFFFFF" accessibilityLabel={t.checking} />
              ) : (
                <Text style={styles.primaryButtonText}>{t.connect}</Text>
              )}
            </Pressable>

            <Text style={styles.note}>{t.skipNote}</Text>
          </>
        )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1 },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  intro: { fontSize: 17, lineHeight: 24, color: colors.text },
  body: { fontSize: 15, lineHeight: 21, color: colors.textMuted },
  securityBox: {
    padding: spacing.md,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  securityTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  providerRow: { flexDirection: 'row', gap: spacing.sm },
  providerCard: {
    flex: 1,
    minHeight: 72,
    padding: spacing.md,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#C9CEC6',
    backgroundColor: colors.card,
    justifyContent: 'center',
  },
  providerSelected: { borderColor: colors.accent, borderWidth: 2, backgroundColor: colors.accentTint },
  providerName: { fontSize: 17, fontWeight: '700', color: colors.text },
  providerCompany: { fontSize: 13, color: colors.textMuted },
  field: { gap: spacing.xs },
  label: { fontSize: 16, fontWeight: '600', color: colors.text },
  input: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: '#C9CEC6',
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.card,
  },
  error: { fontSize: 15, color: '#B42318' },
  primaryButton: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: { fontSize: 17, fontWeight: '600', color: '#FFFFFF' },
  disabled: { opacity: 0.5 },
  card: {
    padding: spacing.lg,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.accent,
    gap: spacing.sm,
  },
  connectedTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  secondaryButton: {
    minHeight: MIN_TOUCH,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#C9CEC6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: { fontSize: 15, fontWeight: '600', color: colors.text },
  note: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
});
