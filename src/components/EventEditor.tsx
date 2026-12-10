import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import type { EventInput } from '@/lib/events';
import { parseClock } from '@/lib/supplements';

/** "2026-12-15" → "tir. 15. dec." på appens sprog. */
export function formatEventDate(date: string): string {
  return new Date(`${date}T12:00:00`).toLocaleDateString(tr.calendar.locale, { weekday: 'short', day: 'numeric', month: 'short' });
}

/** Dato flyttet et antal dage ("YYYY-MM-DD"). */
export function shiftDate(date: string, days: number): string {
  const d = new Date(`${date}T12:00:00`);
  d.setDate(d.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Ny aftale: hvad, hvilken dag og evt. hvornår. */
export function EventEditor({ date, onSave, onCancel }: { date: string; onSave: (e: EventInput) => void; onCancel?: () => void }) {
  const t = tr.events;
  const [title, setTitle] = useState('');
  const [day, setDay] = useState(date);
  const [timeText, setTimeText] = useState('');
  const time = parseClock(timeText);
  const timeBad = timeText.trim() !== '' && !time;
  const can = title.trim() !== '' && !timeBad;

  const save = () => {
    if (!can) return;
    onSave({ date: day, title: title.trim(), ...(time ? { time } : {}) });
    setTitle('');
    setTimeText('');
  };

  return (
    <View style={styles.form}>
      <Text style={styles.label}>{t.what}</Text>
      <TextInput
        value={title}
        onChangeText={setTitle}
        placeholder={t.whatPlaceholder}
        placeholderTextColor={colors.textMuted}
        maxLength={80}
        style={styles.input}
        accessibilityLabel={t.what}
      />
      <Text style={styles.label}>{t.date}</Text>
      <View style={styles.dateRow}>
        <Pressable onPress={() => setDay(shiftDate(day, -1))} accessibilityRole="button" accessibilityLabel={t.prevDay} style={styles.step}>
          <Text style={styles.stepText}>‹</Text>
        </Pressable>
        <Text style={styles.dateText}>{formatEventDate(day)}</Text>
        <Pressable onPress={() => setDay(shiftDate(day, 1))} accessibilityRole="button" accessibilityLabel={t.nextDay} style={styles.step}>
          <Text style={styles.stepText}>›</Text>
        </Pressable>
      </View>
      <Text style={styles.label}>{t.time}</Text>
      <TextInput
        value={timeText}
        onChangeText={setTimeText}
        placeholder={t.timePlaceholder}
        placeholderTextColor={colors.textMuted}
        keyboardType="numbers-and-punctuation"
        maxLength={5}
        style={styles.input}
        accessibilityLabel={t.time}
      />
      {timeBad && <Text style={styles.error}>{t.timeInvalid}</Text>}
      <View style={styles.buttons}>
        {onCancel && <Button label={t.cancel} variant="light" style={styles.flex} onPress={onCancel} />}
        <Button label={t.save} variant="dark" style={styles.flex} onPress={save} disabled={!can} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
  dateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.background, borderRadius: 12 },
  step: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 24, color: colors.accentDark },
  dateText: { fontSize: 16, fontWeight: '600', color: colors.text },
  error: { fontSize: 13, color: colors.error },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
});
