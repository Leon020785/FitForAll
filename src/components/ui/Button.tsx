import { ActivityIndicator, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';

import { colors, MIN_TOUCH, radius } from '@/constants/theme';

import { Icon, type IconName } from './Icon';
import { Text } from './Text';

type Variant = 'primary' | 'dark' | 'outline' | 'light' | 'danger';

interface Props {
  label: string;
  /** Valgfrit ikon foran teksten (aldrig emojis). */
  icon?: IconName;
  onPress?: () => void;
  variant?: Variant;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: ViewStyle;
}

/** Fælles knap. Bruges også inde i <Link asChild>, så style er altid ét objekt. */
export function Button({ label, icon, onPress, variant = 'primary', loading, disabled, accessibilityLabel, style }: Props) {
  const v = VARIANTS[variant];
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      style={StyleSheet.flatten([styles.base, v.box, (disabled || loading) && styles.disabled, style])}
    >
      {loading ? (
        <ActivityIndicator color={v.textColor} />
      ) : (
        <View style={styles.row}>
          {icon && <Icon name={icon} size={17} color={v.textColor} />}
          <Text style={[styles.label, { color: v.textColor }]}>{label}</Text>
        </View>
      )}
    </Pressable>
  );
}

const VARIANTS: Record<Variant, { box: ViewStyle; textColor: string }> = {
  primary: { box: { backgroundColor: colors.accent }, textColor: '#FFFFFF' },
  dark: { box: { backgroundColor: colors.accent }, textColor: '#FFFFFF' },
  outline: { box: { borderWidth: 1.5, borderColor: colors.accent }, textColor: colors.text },
  light: { box: { backgroundColor: colors.card }, textColor: colors.text },
  danger: { box: { backgroundColor: colors.error }, textColor: '#FFFFFF' },
};

const styles = StyleSheet.create({
  base: {
    minHeight: MIN_TOUCH + 8,
    borderRadius: radius.md,
    paddingHorizontal: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { fontSize: 15, fontWeight: '600', flexShrink: 1 },
  disabled: { opacity: 0.5 },
});
