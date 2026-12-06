import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { CostBox } from '@/components/CostBox';
import { AiAvatar } from '@/components/AiAvatar';
import { useProfile } from '@/context/ProfileContext';
import { ageGroup, parseAge } from '@/lib/age';
import { AiConsent, providerName } from '@/components/AiConsent';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';

import { colors, MIN_TOUCH, spacing, fonts } from '@/constants/theme';
import { tr } from '@/i18n';
import {
  deleteAiConnection,
  getStoredAiConnection,
  hasAiConsent,
  saveAiConsent,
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

const t = tr.ai;
const PROVIDER_LIST = Object.keys(PROVIDERS) as AiProvider[];

/** Ét nummereret trin i guiden. */
function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <View style={styles.step} accessibilityLabel={`${t.step(n)}: ${title}`}>
      <View style={styles.stepHead}>
        <View style={styles.stepNumber}>
          <Text style={styles.stepNumberText}>{n}</Text>
        </View>
        <Text style={styles.stepTitle} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {children}
    </View>
  );
}

/**
 * Forbind egen ChatGPT eller Claude (US-09) som en trin-for-trin-guide,
 * så også folk uden teknisk erfaring kan finde og indsætte deres nøgle.
 */
export default function AiScreen() {
  const [connection, setConnection] = useState<AiConnection | null>(null);
  const [loading, setLoading] = useState(true);
  const [provider, setProvider] = useState<AiProvider>('openai');
  const [keyInput, setKeyInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [showStuck, setShowStuck] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pasteEmpty, setPasteEmpty] = useState(false);
  const [consent, setConsent] = useState(false);
  const [parentOk, setParentOk] = useState(false);
  // Aldersregler (lib/age.ts): under 15 ingen AI, 15–17 kun med en forælders samtykke.
  const { values } = useProfile();
  const group = ageGroup(parseAge(values.age));
  const teen = group === 'teen';
  const consentOk = consent && (!teen || parentOk);
  // Forbundet før samtykket fandtes (fx testere): kun fluebenet mangler.
  const [needsConsent, setNeedsConsent] = useState(false);

  const p = PROVIDERS[provider];

  const paste = async () => {
    const text = await Clipboard.getStringAsync();
    setPasteEmpty(text.trim() === '');
    if (text.trim() !== '') setKeyInput(cleanApiKey(text));
  };

  const copyQuestion = async () => {
    await Clipboard.setStringAsync(t.stuckQuestion(p.label, p.guide.site));
    setCopied(true);
  };

  useEffect(() => {
    getStoredAiConnection()
      .then(async (stored) => {
        setConnection(stored);
        if (stored) setNeedsConsent(!(await hasAiConsent(stored.provider)));
      })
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
      await saveAiConsent(provider);
      setNeedsConsent(false);
      setConnection(newConnection);
      setKeyInput('');
    }
    setChecking(false);
  };

  const disconnect = async () => {
    await deleteAiConnection();
    setConnection(null);
    setConsent(false);
    setNeedsConsent(false);
    setResult(null);
  };

  if (loading) {
    return <ActivityIndicator style={styles.center} accessibilityLabel={t.loading} />;
  }

  if (group === 'child') {
    return (
      <Screen title={t.title} back backFallback="/profile" withTabBar={false}>
        <View style={styles.card}>
          <Text style={styles.connectedTitle}>{tr.youth.noAiTitle}</Text>
          <Text style={styles.body}>{tr.youth.noAi}</Text>
          <Button label={t.done} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen title={t.title} back backFallback="/profile" withTabBar={false}>
        <View style={styles.introRow}>
          <AiAvatar size={56} />
          <Text style={[styles.intro, styles.flexText]}>{t.intro}</Text>
        </View>

        <View style={styles.securityBox}>
          <Text style={styles.securityTitle}>{t.securityTitle}</Text>
          <Text style={styles.body}>{t.securityText}</Text>
          <Pressable
            onPress={() => router.push('/privacy')}
            accessibilityRole="link"
            hitSlop={8}
            style={styles.readMore}
          >
            <Text style={styles.readMoreText}>{tr.privacy.readMore}</Text>
          </Pressable>
        </View>

        <CostBox />

        {connection ? (
          <View style={styles.card}>
            <Text style={styles.connectedTitle}>
              {t.connectedTo(PROVIDERS[connection.provider].label)}
            </Text>
            <Text style={styles.body}>{t.keyEnding(maskApiKey(connection.apiKey))}</Text>
            {needsConsent ? (
              <>
                <Text style={styles.connectedTitle}>{tr.aiConsent.needTitle}</Text>
                <Text style={styles.body}>{tr.aiConsent.needText}</Text>
                <AiConsent
                  provider={connection.provider}
                  on={consent}
                  onToggle={() => setConsent((c) => !c)}
                  parent={teen ? { on: parentOk, onToggle: () => setParentOk((c) => !c) } : undefined}
                />
                <Button
                  label={tr.aiConsent.give}
                  disabled={!consentOk}
                  onPress={async () => {
                    await saveAiConsent(connection.provider);
                    setNeedsConsent(false);
                  }}
                />
              </>
            ) : (
              <Text style={styles.body}>{tr.aiConsent.given(providerName(connection.provider))}</Text>
            )}
            <Pressable onPress={disconnect} accessibilityRole="button" style={styles.secondaryButton}>
              <Text style={styles.secondaryButtonText}>{t.disconnect}</Text>
            </Pressable>
            {!needsConsent && (
              <Button
                label={t.done}
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
              />
            )}
          </View>
        ) : (
          <>
            <Text style={styles.guideTitle} accessibilityRole="header">
              {t.guideTitle}
            </Text>
            <Text style={styles.body}>{t.guideTime}</Text>

            <Step n={1} title={t.step1}>
              <View style={styles.providerRow} accessibilityRole="radiogroup">
                {PROVIDER_LIST.map((id) => {
                  const selected = id === provider;
                  return (
                    <Pressable
                      key={id}
                      onPress={() => {
                        setProvider(id);
                        setConsent(false);
                        setParentOk(false);
                        setCopied(false);
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ selected }}
                      style={[styles.providerCard, selected && styles.providerSelected]}
                    >
                      <Text style={styles.providerName}>{PROVIDERS[id].label}</Text>
                      <Text style={styles.providerCompany}>{PROVIDERS[id].company}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <View style={styles.infoBox}>
                <Text style={styles.securityTitle}>{t.subscriptionTitle}</Text>
                <Text style={styles.body}>{t.subscriptionText(p.label, p.guide.site)}</Text>
              </View>
            </Step>

            <Step n={2} title={t.step2}>
              <Text style={styles.body}>{t.step2Text[provider]}</Text>
              <Button
                label={t.open(p.guide.site)}
                variant="outline"
                onPress={() => WebBrowser.openBrowserAsync(p.guide.accountUrl)}
              />
              <Text style={styles.tip}>{t.limitTip}</Text>
            </Step>

            <Step n={3} title={t.step3}>
              <Text style={styles.body}>{t.step3Text(p.guide.createButton)}</Text>
              <Button
                label={t.openKeys}
                variant="outline"
                onPress={() => WebBrowser.openBrowserAsync(p.guide.keysUrl)}
              />
            </Step>

            <Step n={4} title={t.step4}>
              <View style={styles.field}>
                <Text style={styles.label} nativeID="key-label">
                  {t.keyLabel}
                </Text>
                <TextInput
                  value={keyInput}
                  onChangeText={setKeyInput}
                  placeholder={`${p.keyPrefix}…`}
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  accessibilityLabelledBy="key-label"
                  style={styles.input}
                />
              </View>
              <Button label={t.paste} variant="light" onPress={paste} />
              {pasteEmpty && <Text style={styles.error}>{t.pasteEmpty}</Text>}

              {result && result !== 'valid' && (
                <Text style={styles.error} accessibilityLiveRegion="polite">
                  {t.errors[result]}
                </Text>
              )}

              <AiConsent
                provider={provider}
                on={consent}
                onToggle={() => setConsent((c) => !c)}
                parent={teen ? { on: parentOk, onToggle: () => setParentOk((c) => !c) } : undefined}
              />
              {!consentOk && keyInput.trim() !== '' && <Text style={styles.error}>{tr.aiConsent.first}</Text>}

              <Pressable
                onPress={connect}
                disabled={checking || keyInput.trim() === '' || !consentOk}
                accessibilityRole="button"
                accessibilityState={{ disabled: checking || keyInput.trim() === '' || !consentOk }}
                style={StyleSheet.flatten([styles.primaryButton, (checking || keyInput.trim() === '' || !consentOk) && styles.disabled])}
              >
                {checking ? (
                  <ActivityIndicator color="#FFFFFF" accessibilityLabel={t.checking} />
                ) : (
                  <Text style={styles.primaryButtonText}>{t.connect}</Text>
                )}
              </Pressable>
            </Step>

            <View style={styles.stuck}>
              <Pressable
                onPress={() => setShowStuck((v) => !v)}
                accessibilityRole="button"
                accessibilityState={{ expanded: showStuck }}
                style={styles.stuckHead}
              >
                <Text style={styles.stepTitle}>{t.stuckTitle}</Text>
                <Text style={styles.stepTitle}>{showStuck ? '−' : '+'}</Text>
              </Pressable>
              {showStuck && (
                <>
                  <Text style={styles.body}>{t.stuckText}</Text>
                  <View style={styles.questionBox}>
                    <Text style={styles.body} selectable>
                      {t.stuckQuestion(p.label, p.guide.site)}
                    </Text>
                  </View>
                  <Button label={copied ? t.copied : t.copyQuestion} variant="dark" onPress={copyQuestion} />
                  <Text style={styles.tip}>{t.fakeKeyWarning}</Text>
                </>
              )}
            </View>

            <Text style={styles.note}>{t.skipNote}</Text>
          </>
        )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  introRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  flexText: { flex: 1 },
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
  readMore: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  readMoreText: { fontSize: 14, fontWeight: '600', color: colors.accentDark, textDecorationLine: 'underline' },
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
  guideTitle: { fontSize: 22, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  step: { padding: spacing.md, borderRadius: 20, backgroundColor: colors.card, gap: spacing.sm },
  stepHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  stepTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  infoBox: { padding: spacing.md, borderRadius: 16, backgroundColor: colors.lavender, gap: spacing.xs },
  tip: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  stuck: { padding: spacing.md, borderRadius: 20, backgroundColor: colors.mint, gap: spacing.sm },
  stuckHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: MIN_TOUCH },
  questionBox: { padding: spacing.md, borderRadius: 14, backgroundColor: colors.card },
});
