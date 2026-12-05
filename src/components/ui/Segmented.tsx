import { Pressable, StyleSheet, View } from 'react-native';

import { colors, MIN_TOUCH, radius, shadow } from '@/constants/theme';

import { Text } from './Text';

interface Props<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Vælger med 2–4 valg øverst på en skærm (fx "I dag | Plan | Historik"). */
export function Segmented<T extends string>({ options, value, onChange }: Props<T>) {
  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={StyleSheet.flatten([styles.option, selected && styles.selected])}
          >
            <Text style={[styles.text, selected && styles.textSelected]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.pill, padding: 4, ...shadow },
  option: { flex: 1, minHeight: MIN_TOUCH, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  selected: { backgroundColor: colors.accent },
  text: { fontSize: 14, fontWeight: '600', color: colors.textMuted },
  textSelected: { color: '#FFFFFF' },
});
