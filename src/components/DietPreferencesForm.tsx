import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui/Text';

import { colors, MIN_TOUCH, spacing, fonts } from '@/constants/theme';
import { tr } from '@/i18n';
import { DIET_TYPES, normalizeExclusions, type DietPreferences } from '@/lib/diet';
import { Icon } from '@/components/ui/Icon';

interface Props {
  value: DietPreferences;
  onChange: (value: DietPreferences) => void;
}

const t = tr.diet;

/** Kostform og fravalgt mad (US-07). Brugeren kan altid ændre valget. */
export function DietPreferencesForm({ value, onChange }: Props) {
  const [draft, setDraft] = useState('');

  const addExclusion = () => {
    const excludedFoods = normalizeExclusions([...value.excludedFoods, draft]);
    onChange({ ...value, excludedFoods });
    setDraft('');
  };

  const removeExclusion = (food: string) =>
    onChange({ ...value, excludedFoods: value.excludedFoods.filter((f) => f !== food) });

  return (
    <View style={styles.wrapper}>
      <Text style={styles.label}>{t.question}</Text>
      <View style={styles.chipRow} accessibilityRole="radiogroup">
        {DIET_TYPES.map((diet) => {
          const selected = value.diet === diet;
          return (
            <Pressable
              key={diet}
              onPress={() => onChange({ ...value, diet })}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.chip, selected && styles.chipSelected]}
            >
              <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                {t.types[diet]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.label} nativeID="exclude-label">
        {t.excludeQuestion}
      </Text>
      <View style={styles.addRow}>
        <TextInput
          value={draft}
          onChangeText={setDraft}
          onSubmitEditing={addExclusion}
          placeholder={t.excludePlaceholder}
          returnKeyType="done"
          accessibilityLabelledBy="exclude-label"
          style={styles.input}
        />
        <Pressable
          onPress={addExclusion}
          disabled={draft.trim() === ''}
          accessibilityRole="button"
          style={[styles.addButton, draft.trim() === '' && styles.addButtonDisabled]}
        >
          <Text style={styles.addButtonText}>{t.add}</Text>
        </Pressable>
      </View>

      {value.excludedFoods.length > 0 && (
        <View style={styles.chipRow}>
          {value.excludedFoods.map((food) => (
            <Pressable
              key={food}
              onPress={() => removeExclusion(food)}
              accessibilityRole="button"
              accessibilityLabel={t.removeLabel(food)}
              style={[styles.chip, styles.excludedChip]}
            >
              <View style={styles.chipInner}>
                <Text style={styles.chipText}>{food}</Text>
                <Icon name="close" size={13} color={colors.textMuted} />
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  label: { fontSize: 16, fontWeight: '600', color: colors.text },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    minHeight: MIN_TOUCH,
    paddingHorizontal: 14,
    justifyContent: 'center',
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.card,
  },
  chipSelected: { borderColor: colors.accent, borderWidth: 2, backgroundColor: colors.accent },
  chipText: { fontSize: 15, color: colors.text },
  chipTextSelected: { fontWeight: '600', color: '#FFFFFF' },
  excludedChip: { borderStyle: 'dashed' },
  addRow: { flexDirection: 'row', gap: spacing.sm },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    fontSize: 17,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.card,
  },
  addButton: {
    minHeight: 52,
    minWidth: 80,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.accent,
  },
  addButtonDisabled: { opacity: 0.5 },
  addButtonText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  chipInner: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
