import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { CheckRow } from '@/components/ui/CheckRow';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { recordSent } from '@/lib/share/history';
import { sharePdfDocument, shareProgressPhoto, type PhotoShareResult } from '@/lib/share/photo-share';

/** Del et sundhedsdokument (fx blodprøvesvar) – kun frivilligt, på eget ansvar og direkte fra telefonen. */
export default function ShareHealthScreen() {
  const t = tr.health;
  const [consent, setConsent] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const run = async (action: () => Promise<PhotoShareResult>) => {
    if (!consent) return setMsg(t.needConsent);
    setMsg(null);
    const result = await action().catch(() => 'unavailable' as const);
    if (result === 'shared') {
      setMsg(t.sent);
      await recordSent({ kind: 'health' });
    }
    else if (result === 'denied') setMsg(t.denied);
    else if (result === 'unavailable') setMsg(t.unavailable);
  };

  return (
    <Screen title={t.screenTitle} back backFallback={{ pathname: '/coach', params: { view: 'trainer' } }} withTabBar={false}>
      <Text style={styles.text}>{t.hint}</Text>
      <View style={styles.warning}>
        <Text style={styles.warningText}>{t.warning}</Text>
      </View>
      <CheckRow label={t.consent} hint={t.consentHint} on={consent} onPress={() => setConsent((v) => !v)} />
      <Button label={t.pdf} onPress={() => run(() => sharePdfDocument(t.dialogTitle))} disabled={!consent} />
      <Button label={t.photo} variant="outline" onPress={() => run(() => shareProgressPhoto('camera', t.dialogTitle))} disabled={!consent} />
      <Button label={t.library} variant="outline" onPress={() => run(() => shareProgressPhoto('library', t.dialogTitle))} disabled={!consent} />
      {msg && (
        <Text style={styles.msg} accessibilityLiveRegion="polite">
          {msg}
        </Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  warning: { backgroundColor: colors.rose, borderRadius: radius.md, padding: spacing.md },
  warningText: { fontSize: 14, lineHeight: 21, fontWeight: '600', color: colors.text },
  msg: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
});
