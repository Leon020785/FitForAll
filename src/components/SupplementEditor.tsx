import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { cleanText, SUPPLEMENT_TIMES, type SupplementInput, type SupplementTime } from '@/lib/supplements';
import { Icon } from '@/components/ui/Icon';

/** Træner: skriv en vitaminliste, der sendes med i delekoden. */
export function SupplementEditor({ value, onChange }: { value: SupplementInput[]; onChange: (next: SupplementInput[]) => void }) {
  const t = tr.supplements;
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [time, setTime] = useState<SupplementTime>('morning');

  const add = () => {
    const n = cleanText(name, 60);
    if (!n || value.length >= 15) return;
    onChange([...value, { name: n, amount: cleanText(amount, 40), time }]);
    setName('');
    setAmount('');
  };

  return (
    <View style={styles.wrap}>
      {value.map((s, i) => (
        <View key={`${s.name}-${i}`} style={styles.item}>
          <Text style={styles.itemText}>
            {s.name}
            {s.amount ? ` · ${s.amount}` : ''} · {t.times[s.time]}
          </Text>
          <Pressable
            onPress={() => onChange(value.filter((_, j) => j !== i))}
            accessibilityRole="button"
            accessibilityLabel={t.removeTitle(s.name)}
            style={styles.remove}
          >
            <Icon name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      ))}
      <TextInput
        value={name}
        onChangeText={setName}
        placeholder={t.namePlaceholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={t.name}
        style={styles.input}
        maxLength={60}
      />
      <TextInput
        value={amount}
        onChangeText={setAmount}
        placeholder={t.amountPlaceholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={t.amount}
        style={styles.input}
        maxLength={40}
      />
      <View style={styles.chips} accessibilityRole="radiogroup">
        {SUPPLEMENT_TIMES.map((tm) => (
          <Pressable
            key={tm}
            onPress={() => setTime(tm)}
            accessibilityRole="radio"
            accessibilityState={{ checked: time === tm }}
            style={[styles.chip, time === tm && styles.chipOn]}
          >
            <Text style={[styles.chipText, time === tm && styles.chipTextOn]}>{t.times[tm]}</Text>
          </Pressable>
        ))}
      </View>
      <Button label={`+ ${t.add}`} variant="outline" onPress={add} disabled={name.trim() === ''} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  item: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderRadius: radius.sm, paddingLeft: 14 },
  itemText: { flex: 1, fontSize: 15, color: colors.text },
  remove: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  input: {
    minHeight: MIN_TOUCH,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.card,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', backgroundColor: colors.card },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextOn: { color: '#FFFFFF' },
});
