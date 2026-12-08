import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { saveSleep } from '@/hooks/useSleep';
import { tr } from '@/i18n';
import { healthSleepSupported, readSleepFromHealth } from '@/lib/health-sleep';
import { splitMinutes } from '@/lib/sleep';

/**
 * "Apple Sundhed" i Profil: viser tydeligt, at appen bruger Apple Sundhed (HealthKit),
 * hvad den læser (kun søvn), og at dataene bliver på telefonen (Apple 2.5.1 og 5.1.3).
 * Kun på iPhone.
 */
export function AppleHealthCard() {
  const t = tr.appleHealth;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  if (!healthSleepSupported) return null;

  const connect = async () => {
    setBusy(true);
    setMsg(null);
    const r = await readSleepFromHealth();
    setBusy(false);
    if (r.ok) {
      await saveSleep(r.minutes, 'health');
      const { h, m } = splitMinutes(r.minutes);
      setMsg(t.got(tr.sleep.hm(h, m)));
    } else {
      setMsg(r.reason === 'none' ? tr.sleep.healthNone : tr.sleep.healthUnavailable);
    }
  };

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <View style={styles.iconBox}>
          <Icon name="heart" color="#E0245E" />
        </View>
        <Text style={styles.title} accessibilityRole="header">
          {t.title}
        </Text>
      </View>
      <Text style={styles.text}>{t.what}</Text>
      <Text style={styles.small}>{t.privacy}</Text>
      <Button label={t.button} icon="heart" variant="outline" onPress={connect} loading={busy} />
      {msg && (
        <Text style={styles.small} accessibilityLiveRegion="polite">
          {msg}
        </Text>
      )}
      <Text style={styles.small}>{t.manage}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  iconBox: { width: 40, height: 40, borderRadius: 12, backgroundColor: colors.healthBox, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
});
