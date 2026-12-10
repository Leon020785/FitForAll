import { useState } from 'react';
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { SupplementAdvice } from '@/components/SupplementAdvice';
import { Button } from '@/components/ui/Button';
import { CheckRow } from '@/components/ui/CheckRow';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { useMarkFeature } from '@/hooks/useDiscover';
import {
  addSupplement,
  removeSupplement,
  updateSupplement,
  setShareSupplementsWithAi,
  toggleSupplement,
  useSupplements,
} from '@/hooks/useSupplements';
import { tr } from '@/i18n';
import { isMinor } from '@/lib/age';
import { validateProfile } from '@/lib/profile-validation';
import { byTime, parseClock, SUPPLEMENT_TIMES, type Supplement, type SupplementTime } from '@/lib/supplements';
import { Icon } from '@/components/ui/Icon';

/** Mine vitaminer: egen liste, kryds af hver dag. */
export default function VitaminsScreen() {
  useMarkFeature('vitamins');
  const t = tr.supplements;
  const { list, taken, shareWithAi } = useSupplements();
  const { values } = useProfile();
  const profile = validateProfile(values);
  const minor = profile.ok && isMinor(profile.body.ageYears);

  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [amount, setAmount] = useState('');
  const [time, setTime] = useState<SupplementTime>('morning');
  const [clockText, setClockText] = useState('');
  /** Det vitamin, der rettes (null = nyt). */
  const [editing, setEditing] = useState<string | null>(null);
  const clockBad = clockText.trim() !== '' && !parseClock(clockText);

  const close = () => {
    setName('');
    setAmount('');
    setClockText('');
    setEditing(null);
    setAdding(false);
  };

  const save = async () => {
    if (clockBad) return;
    const input = { name, amount, time, clock: parseClock(clockText) };
    const ok = editing ? await updateSupplement(editing, input) : await addSupplement(input);
    if (ok) close();
  };

  const startEdit = (s: Supplement) => {
    setEditing(s.id);
    setName(s.name);
    setAmount(s.amount);
    setTime(s.time);
    setClockText(s.clock ?? '');
    setAdding(true);
  };

  const confirmRemove = (s: Supplement) =>
    Alert.alert(t.removeTitle(s.name), undefined, [
      { text: t.cancel, style: 'cancel' },
      { text: t.remove, style: 'destructive', onPress: () => removeSupplement(s.id) },
    ]);

  const groups = byTime(list);
  const done = list.filter((s) => taken.includes(s.id)).length;

  return (
    <Screen
      title={t.title}
      subtitle={list.length > 0 ? t.progress(done, list.length) : undefined}
      back
      backFallback="/"
      withTabBar={false}
    >
      <Text style={styles.muted}>{t.intro}</Text>

      {list.length === 0 && !adding && (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{t.empty}</Text>
        </View>
      )}

      {SUPPLEMENT_TIMES.map((tm) =>
        groups[tm].length === 0 ? null : (
          <View key={tm} style={styles.group}>
            <Text style={styles.groupTitle} accessibilityRole="header">
              {t.times[tm]}
            </Text>
            {groups[tm].map((s) => (
              <View key={s.id} style={styles.itemRow}>
                <View style={styles.flex}>
                  <CheckRow
                    label={s.name}
                    hint={[s.clock ? t.atClock(s.clock) : '', s.amount, s.from !== 'me' ? t.from[s.from] : ''].filter(Boolean).join(' · ') || undefined}
                    on={taken.includes(s.id)}
                    onPress={() => toggleSupplement(s.id)}
                  />
                </View>
                <Pressable
                  onPress={() => startEdit(s)}
                  accessibilityRole="button"
                  accessibilityLabel={t.editTitle(s.name)}
                  style={styles.remove}
                >
                  <Icon name="edit" size={18} color={colors.textMuted} />
                </Pressable>
                <Pressable
                  onPress={() => confirmRemove(s)}
                  accessibilityRole="button"
                  accessibilityLabel={t.removeTitle(s.name)}
                  style={styles.remove}
                >
                  <Icon name="close" size={18} color={colors.textMuted} />
                </Pressable>
              </View>
            ))}
          </View>
        ),
      )}

      {adding ? (
        <View style={styles.form}>
          <Text style={styles.label}>{t.name}</Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder={t.namePlaceholder}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            maxLength={60}
            autoFocus
          />
          <Text style={styles.label}>{t.amount}</Text>
          <TextInput
            value={amount}
            onChangeText={setAmount}
            placeholder={t.amountPlaceholder}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            maxLength={40}
          />
          <Text style={styles.label}>{t.when}</Text>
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
          <Text style={styles.label}>{t.clock}</Text>
          <TextInput
            value={clockText}
            onChangeText={setClockText}
            placeholder={t.clockPlaceholder}
            placeholderTextColor={colors.textMuted}
            style={styles.input}
            maxLength={5}
            keyboardType="numbers-and-punctuation"
          />
          <Text style={clockBad ? styles.error : styles.muted}>{clockBad ? t.clockInvalid : t.clockHint}</Text>
          <View style={styles.formButtons}>
            <Button label={t.cancel} variant="light" style={styles.flex} onPress={close} />
            <Button label={t.save} variant="dark" style={styles.flex} onPress={save} disabled={name.trim() === '' || clockBad} />
          </View>
        </View>
      ) : (
        <Button label={`+ ${t.add}`} variant="outline" onPress={() => setAdding(true)} />
      )}

      <View style={styles.card}>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleTitle}>{t.shareToggle}</Text>
          <ToggleSwitch value={shareWithAi} onChange={setShareSupplementsWithAi} label={t.shareToggle} />
        </View>
        <Text style={styles.muted}>{t.shareHint}</Text>
      </View>

      <SupplementAdvice minor={minor} />

      <Text style={styles.note}>{minor ? t.minorNote : t.medicineNote}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  muted: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  empty: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: spacing.md },
  emptyText: { fontSize: 14, lineHeight: 20, color: colors.text },
  group: { gap: spacing.sm },
  groupTitle: { fontSize: 13, fontWeight: '700', letterSpacing: 0.4, color: colors.textMuted, textTransform: 'uppercase' },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  remove: { width: MIN_TOUCH, height: MIN_TOUCH, borderRadius: MIN_TOUCH / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  form: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  label: { fontSize: 14, fontWeight: '600', color: colors.text },
  input: {
    minHeight: MIN_TOUCH,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextOn: { color: '#FFFFFF' },
  formButtons: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  toggleTitle: { flex: 1, fontSize: 16, fontWeight: '600', color: colors.text },
  error: { fontSize: 13, color: colors.error },
  note: { fontSize: 13, lineHeight: 19, color: colors.textMuted, fontStyle: 'italic' },
});
