import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/Text';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { colors, radius, spacing } from '@/constants/theme';
import { setDiscoverHidden, useDiscover } from '@/hooks/useDiscover';
import { tr } from '@/i18n';

/** Profil: slå "Opdag appen"-kortet til og fra. */
export function DiscoverToggle() {
  const t = tr.discover;
  const { hidden } = useDiscover();
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <Text style={styles.title}>{t.toggle}</Text>
        <ToggleSwitch value={!hidden} onChange={(on) => setDiscoverHidden(!on)} label={t.toggle} />
      </View>
      <Text style={styles.small}>{t.toggleHint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  small: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
});
