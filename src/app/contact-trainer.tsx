import { useState } from 'react';
import { Linking, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useShareSettings } from '@/hooks/useShareSettings';
import { tr } from '@/i18n';
import { normalizePhone, smsUrl, whatsappUrl } from '@/lib/share/contact';
import { recordSent } from '@/lib/share/history';

/** "Skriv til din træner": gem trænerens navn og nummer, og åbn WhatsApp eller SMS. */
export default function ContactTrainerScreen() {
  const t = tr.contact;
  const [settings, update] = useShareSettings();
  const [phone, setPhone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!settings) return null;

  const shownPhone = phone ?? (settings.trainerPhone ? `+${settings.trainerPhone}` : '');
  const savePhone = () => {
    if (phone === null) return;
    const digits = normalizePhone(phone);
    if (phone.trim() === '') {
      update({ trainerPhone: '' });
      setError(null);
    } else if (!digits) setError(t.phoneInvalid);
    else {
      update({ trainerPhone: digits });
      setError(null);
    }
  };

  const open = async (url: string) => {
    savePhone();
    try {
      await Linking.openURL(url);
      await recordSent({ kind: 'message', channel: url.startsWith('sms:') ? 'sms' : 'whatsapp' });
    } catch {
      setError(t.noApp);
    }
  };

  const digits = phone !== null ? normalizePhone(phone) : settings.trainerPhone || null;
  const greeting = t.greeting(settings.trainerName);

  return (
    <Screen title={t.title} back backFallback={{ pathname: '/coach', params: { view: 'trainer' } }} withTabBar={false}>
      <Text style={styles.text}>{t.hint}</Text>
      <View style={styles.card}>
        <Text style={styles.label}>{t.trainerName}</Text>
        <TextInput
          value={settings.trainerName}
          onChangeText={(trainerName) => update({ trainerName })}
          maxLength={40}
          accessibilityLabel={t.trainerName}
          style={styles.input}
        />
        <Text style={styles.label}>{t.trainerPhone}</Text>
        <TextInput
          value={shownPhone}
          onChangeText={setPhone}
          onBlur={savePhone}
          placeholder={t.phonePlaceholder}
          placeholderTextColor={colors.textMuted}
          keyboardType="phone-pad"
          autoComplete="tel"
          accessibilityLabel={t.trainerPhone}
          style={styles.input}
        />
        <Text style={styles.small}>{t.phoneHint}</Text>
        {error && (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {error}
          </Text>
        )}
      </View>
      <Button label={t.whatsapp} onPress={() => digits && open(whatsappUrl(digits, greeting))} disabled={!digits} />
      <Button label={t.sms} variant="outline" onPress={() => digits && open(smsUrl(digits))} disabled={!digits} />
      <Text style={styles.small}>{t.why}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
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
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  error: { fontSize: 14, fontWeight: '600', color: colors.error },
});
