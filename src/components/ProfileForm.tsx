import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ui/Text';

import { colors, MIN_TOUCH, spacing, fonts } from '@/constants/theme';
import { tr } from '@/i18n';
import { ACTIVITY_FACTORS, type ActivityLevel, type Sex } from '@/lib/energy';
import {
  PROFILE_LIMITS,
  type ProfileErrorCode,
  type ProfileField,
  type ProfileFormValues,
} from '@/lib/profile-validation';

interface Props {
  values: ProfileFormValues;
  onChange: (values: ProfileFormValues) => void;
  /** Vis alle fejl med det samme (fx når brugeren trykker "Gem"). */
  showAllErrors?: boolean;
  activity: ActivityLevel;
  onActivityChange: (activity: ActivityLevel) => void;
  errors: Partial<Record<ProfileField, ProfileErrorCode>>;
}

const t = tr.profile;
const ACTIVITY_LEVELS = Object.keys(ACTIVITY_FACTORS) as ActivityLevel[];

/** Profilformular med skrift (US-03a). Validering sker i lib/profile-validation. */
export function ProfileForm({ values, onChange, activity, onActivityChange, errors, showAllErrors }: Props) {
  // Fejl vises først, når brugeren har forladt et felt – ikke mens man skriver første tegn.
  const [touched, setTouched] = useState<Partial<Record<ProfileField, boolean>>>({});

  const errorText = (field: 'age' | 'height' | 'weight'): string | null => {
    const code = errors[field];
    if (!code || !(touched[field] || showAllErrors)) return null;
    if (code === 'outOfRange') {
      const { min, max } = PROFILE_LIMITS[field];
      return t.errors.outOfRange(min, max);
    }
    return t.errors[code];
  };

  const numberField = (field: 'age' | 'height' | 'weight', label: string) => {
    const error = errorText(field);
    return (
      <View style={styles.field}>
        <Text style={styles.label} nativeID={`${field}-label`}>
          {label}
        </Text>
        <TextInput
          value={values[field]}
          onChangeText={(text) => onChange({ ...values, [field]: text })}
          onBlur={() => setTouched((prev) => ({ ...prev, [field]: true }))}
          keyboardType="decimal-pad"
          accessibilityLabelledBy={`${field}-label`}
          style={[styles.input, error ? styles.inputError : null]}
        />
        {error && <Text style={styles.error}>{error}</Text>}
      </View>
    );
  };

  const chip = (selected: boolean, label: string, onPress: () => void) => (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  );

  const sexOptions: { value: Sex; label: string }[] = [
    { value: 'female', label: t.female },
    { value: 'male', label: t.male },
  ];

  return (
    <View style={styles.form}>
      <Text style={styles.title}>{t.title}</Text>

      <View style={styles.field}>
        <Text style={styles.label}>{t.sex}</Text>
        <View style={styles.chipRow} accessibilityRole="radiogroup">
          {sexOptions.map((o) =>
            chip(values.sex === o.value, o.label, () => onChange({ ...values, sex: o.value })),
          )}
        </View>
        {showAllErrors && errors.sex && <Text style={styles.error}>{tr.profileEdit.sexRequired}</Text>}
      </View>

      {numberField('age', t.age)}
      {numberField('height', t.height)}
      {numberField('weight', t.weight)}

      <View style={styles.field}>
        <Text style={styles.label}>{t.activity}</Text>
        <View style={styles.chipRow} accessibilityRole="radiogroup">
          {ACTIVITY_LEVELS.map((level) =>
            chip(activity === level, t.activityLevels[level], () => onActivityChange(level)),
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: spacing.md },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  field: { gap: spacing.xs },
  label: { fontSize: 16, fontWeight: '600', color: colors.text },
  input: {
    minHeight: 52,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    fontSize: 18,
    fontFamily: fonts.regular,
    color: colors.text,
    backgroundColor: colors.card,
  },
  inputError: { borderColor: colors.error },
  error: { fontSize: 14, color: colors.error },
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
});
