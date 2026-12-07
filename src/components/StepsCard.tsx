import { Linking, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { colors, radius, spacing } from '@/constants/theme';
import { useStepBurn, useSteps } from '@/hooks/useSteps';
import { tr } from '@/i18n';
import { formatNumber } from '@/lib/format';
import { Icon } from '@/components/ui/Icon';

/** Din dag: dagens skridt og ekstra forbrænding. Spørger én gang, om den skal slås til. */
export function StepsCard() {
  const t = tr.steps;
  const { status, setEnabled, android } = useSteps();
  const { steps, extraKcal } = useStepBurn();

  if (status === 'off' || status === 'unavailable') return null;

  if (status === 'undecided') {
    return (
      <View style={styles.card}>
        <View style={styles.iconTitle}>
        <Icon name="steps" size={18} />
        <Text style={styles.title}>{t.title}</Text>
      </View>
        <Text style={styles.text}>{t.ask}</Text>
        {android && <Text style={styles.small}>{t.android}</Text>}
        <View style={styles.row}>
          <Button label={t.yes} style={styles.flex} onPress={() => setEnabled(true)} />
          <Button label={t.no} variant="outline" style={styles.flex} onPress={() => setEnabled(false)} />
        </View>
      </View>
    );
  }

  if (status === 'denied') {
    return (
      <View style={styles.card}>
        <View style={styles.iconTitle}>
        <Icon name="steps" size={18} />
        <Text style={styles.title}>{t.title}</Text>
      </View>
        <Text style={styles.small}>{t.denied}</Text>
        <Button label={t.settings} variant="outline" onPress={() => Linking.openSettings()} />
      </View>
    );
  }

  return (
    <View style={styles.card} accessible accessibilityLabel={`${t.title}: ${t.value(formatNumber(steps))}`}>
      <View style={styles.iconTitle}>
        <Icon name="steps" size={18} />
        <Text style={styles.title}>{t.title}</Text>
      </View>
      <Text style={styles.value}>{t.value(formatNumber(steps))}</Text>
      <Text style={styles.text}>{extraKcal > 0 ? t.extra(formatNumber(extraKcal)) : t.none}</Text>
      {android && <Text style={styles.small}>{t.android}</Text>}
    </View>
  );
}

/** Profil: "Brug skridttæller" Til/Fra. */
export function StepsToggle() {
  const t = tr.steps;
  const { status, setEnabled, android } = useSteps();
  if (status === 'unavailable') return null;
  return (
    <View style={styles.card}>
      <View style={styles.toggleRow}>
        <Text style={styles.toggleTitle}>{t.toggle}</Text>
        <ToggleSwitch value={status === 'on' || status === 'denied'} onChange={(on) => setEnabled(on)} label={t.toggle} />
      </View>
      <Text style={styles.small}>{t.hint}</Text>
      {android && <Text style={styles.small}>{t.android}</Text>}
      {status === 'denied' && (
        <>
          <Text style={styles.small}>{t.denied}</Text>
          <Button label={t.settings} variant="outline" onPress={() => Linking.openSettings()} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  value: { fontSize: 24, fontWeight: '700', color: colors.text },
  text: { fontSize: 14, lineHeight: 20, color: colors.text },
  small: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
  row: { flexDirection: 'row', gap: spacing.sm },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  toggleTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  iconTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
});
