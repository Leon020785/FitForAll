import { StyleSheet, Switch, View } from 'react-native';

import { colors } from '@/constants/theme';
import { tr } from '@/i18n';

import { Text } from './Text';

/** Kontakt (til/fra), der er tydelig både slået til og fra – med teksten "Til"/"Fra" ved siden af. */
export function ToggleSwitch({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <View style={styles.row}>
      <Text style={[styles.state, value && styles.stateOn]}>{value ? tr.common.on : tr.common.off}</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: OFF_TRACK, true: colors.accent }}
        ios_backgroundColor={OFF_TRACK}
        thumbColor="#FFFFFF"
        accessibilityLabel={label}
      />
    </View>
  );
}

/** Mørk nok grå til at kunne ses på et hvidt kort. */
const OFF_TRACK = '#9AA0A6';

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  state: { fontSize: 13, fontWeight: '700', color: colors.textMuted, minWidth: 24, textAlign: 'right' },
  stateOn: { color: colors.accentDark },
});
