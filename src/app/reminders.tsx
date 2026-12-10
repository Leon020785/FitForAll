import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { tr } from '@/i18n';
import { getValue } from '@/lib/db';
import { DEFAULT_SETTINGS, type ReminderSettings } from '@/lib/reminders/plan';
import { ensurePermission, loadReminderSettings, saveReminderSettings } from '@/lib/reminders/scheduler';
import { parseClock } from '@/lib/supplements';
import { parseWeekdays } from '@/lib/training/schedule';

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** Påmindelser: brugeren vælger selv hvad og hvornår. Alt bliver på telefonen. */
export default function RemindersScreen() {
  const t = tr.reminders;
  const [s, setS] = useState<ReminderSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [denied, setDenied] = useState(false);
  const [trainingDays, setTrainingDays] = useState<number[]>([]);

  useEffect(() => {
    loadReminderSettings().then((x) => {
      setS(x);
      setLoaded(true);
    });
    getValue('training_days_v1')
      .then((raw) => setTrainingDays(parseWeekdays(raw)))
      .catch(() => undefined);
  }, []);

  /** Gemmer – og spørger om lov første gang, noget slås til. */
  const update = async (next: ReminderSettings, turningOn = false) => {
    setS(next);
    if (turningOn && !(await ensurePermission())) {
      setDenied(true);
      return;
    }
    setDenied(false);
    await saveReminderSettings(next);
  };

  if (!loaded) return <Screen title={t.title} back backFallback="/profile" withTabBar={false}>{null}</Screen>;

  return (
    <Screen title={t.title} back backFallback="/profile" withTabBar={false}>
      <Text style={styles.muted}>{t.intro}</Text>

      {denied && (
        <View style={styles.warn}>
          <Text style={styles.warnText}>{t.denied}</Text>
          <Button label={t.openSettings} variant="dark" onPress={() => Linking.openSettings()} />
        </View>
      )}

      <Section title={t.vitamins} hint={t.vitaminsHint} on={s.vitamins} onChange={(on) => update({ ...s, vitamins: on }, on)} />

      <Section title={t.water} hint={t.waterHint} on={s.water.on} onChange={(on) => update({ ...s, water: { ...s.water, on } }, on)}>
        <TimeList
          times={s.water.times}
          onChange={(times) => update({ ...s, water: { ...s.water, times } })}
        />
      </Section>

      <Section
        title={t.training}
        hint={trainingDays.length > 0 ? t.trainingHint : t.noTrainingDays}
        on={s.training.on}
        onChange={(on) => update({ ...s, training: { ...s.training, on } }, on)}
      >
        <TimeField
          label={t.time}
          value={s.training.time}
          onSave={(time) => update({ ...s, training: { ...s.training, time } })}
        />
      </Section>

      <Section title={t.meals} hint={t.mealsHint} on={s.meals.on} onChange={(on) => update({ ...s, meals: { ...s.meals, on } }, on)}>
        <View style={styles.chips}>
          {([0, 15, 30] as const).map((m) => (
            <Pressable
              key={m}
              onPress={() => update({ ...s, meals: { ...s.meals, minutesBefore: m } })}
              accessibilityRole="radio"
              accessibilityState={{ checked: s.meals.minutesBefore === m }}
              style={[styles.chip, s.meals.minutesBefore === m && styles.chipOn]}
            >
              <Text style={[styles.chipText, s.meals.minutesBefore === m && styles.chipTextOn]}>{t.before[m]}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <CustomReminders
        list={s.custom}
        onChange={(custom, added) => update({ ...s, custom }, added)}
      />

      <Text style={styles.note}>{t.privacy}</Text>
    </Screen>
  );
}

function Section(props: { title: string; hint: string; on: boolean; onChange: (on: boolean) => void; children?: React.ReactNode }) {
  return (
    <View style={styles.card}>
      <View style={styles.row}>
        <View style={styles.flex}>
          <Text style={styles.title}>{props.title}</Text>
          <Text style={styles.muted}>{props.hint}</Text>
        </View>
        <ToggleSwitch value={props.on} onChange={props.onChange} label={props.title} />
      </View>
      {props.on && props.children}
    </View>
  );
}

function TimeField({ label, value, onSave }: { label: string; value: string; onSave: (hm: string) => void }) {
  const [text, setText] = useState(value);
  const parsed = parseClock(text);
  return (
    <View style={styles.gap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={text}
        onChangeText={setText}
        onEndEditing={() => (parsed ? onSave(parsed) : setText(value))}
        placeholder={tr.reminders.timePlaceholder}
        placeholderTextColor={colors.textMuted}
        keyboardType="numbers-and-punctuation"
        maxLength={5}
        style={styles.input}
        accessibilityLabel={label}
      />
      {text.trim() !== '' && !parsed && <Text style={styles.error}>{tr.reminders.timeInvalid}</Text>}
    </View>
  );
}

function TimeList({ times, onChange }: { times: string[]; onChange: (times: string[]) => void }) {
  const t = tr.reminders;
  const [text, setText] = useState('');
  const parsed = parseClock(text);
  const add = () => {
    if (!parsed || times.includes(parsed) || times.length >= 8) return;
    onChange([...times, parsed].sort());
    setText('');
  };
  return (
    <View style={styles.gap}>
      <Text style={styles.label}>{t.times}</Text>
      <View style={styles.chips}>
        {times.map((hm) => (
          <Pressable
            key={hm}
            onPress={() => times.length > 1 && onChange(times.filter((x) => x !== hm))}
            accessibilityRole="button"
            accessibilityLabel={t.removeTime(hm)}
            style={[styles.chip, styles.chipOn, styles.timeChip]}
          >
            <Text style={[styles.chipText, styles.chipTextOn]}>{hm}</Text>
            {times.length > 1 && <Icon name="close" size={14} color="#FFFFFF" />}
          </Pressable>
        ))}
      </View>
      <View style={styles.row}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder={t.timePlaceholder}
          placeholderTextColor={colors.textMuted}
          keyboardType="numbers-and-punctuation"
          maxLength={5}
          style={[styles.input, styles.flex]}
          accessibilityLabel={t.addTime}
        />
        <Button label={t.addTime} variant="outline" onPress={add} disabled={!parsed} />
      </View>
    </View>
  );
}

function CustomReminders({ list, onChange }: { list: ReminderSettings['custom']; onChange: (next: ReminderSettings['custom'], added: boolean) => void }) {
  const t = tr.reminders;
  const days = tr.calendar.weekdaysShort;
  const [text, setText] = useState('');
  const [time, setTime] = useState('');
  const [picked, setPicked] = useState<number[]>([]);
  const parsed = parseClock(time);
  const can = text.trim() !== '' && parsed !== null && list.length < 10;

  const add = () => {
    if (!can) return;
    onChange([...list, { id: newId(), text: text.trim().slice(0, 120), time: parsed!, days: picked }], true);
    setText('');
    setTime('');
    setPicked([]);
  };

  return (
    <View style={styles.card}>
      <Text style={styles.title}>{t.custom}</Text>
      <Text style={styles.muted}>{t.customHint}</Text>
      {list.map((c) => (
        <View key={c.id} style={styles.customRow}>
          <View style={styles.flex}>
            <Text style={styles.customText}>{c.text}</Text>
            <Text style={styles.muted}>
              {c.time} · {c.days.length === 0 || c.days.length === 7 ? t.everyDay : c.days.map((d) => days[d]).join(', ')}
            </Text>
          </View>
          <Pressable
            onPress={() => onChange(list.filter((x) => x.id !== c.id), false)}
            accessibilityRole="button"
            accessibilityLabel={t.removeCustom(c.text)}
            style={styles.remove}
          >
            <Icon name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      ))}
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t.customPlaceholder}
        placeholderTextColor={colors.textMuted}
        maxLength={120}
        style={styles.input}
        accessibilityLabel={t.customPlaceholder}
      />
      <TextInput
        value={time}
        onChangeText={setTime}
        placeholder={t.timePlaceholder}
        placeholderTextColor={colors.textMuted}
        keyboardType="numbers-and-punctuation"
        maxLength={5}
        style={styles.input}
        accessibilityLabel={t.time}
      />
      {time.trim() !== '' && !parsed && <Text style={styles.error}>{t.timeInvalid}</Text>}
      <View style={styles.chips}>
        {days.map((d, i) => {
          const on = picked.includes(i);
          return (
            <Pressable
              key={i}
              onPress={() => setPicked(on ? picked.filter((x) => x !== i) : [...picked, i].sort())}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              style={[styles.dayChip, on && styles.chipOn]}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{d}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={styles.muted}>{picked.length === 0 ? t.everyDay : ''}</Text>
      <Button label={t.addCustom} icon="check" onPress={add} disabled={!can} />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: spacing.sm },
  muted: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  note: { fontSize: 13, lineHeight: 19, color: colors.textMuted, fontStyle: 'italic' },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { fontSize: 16, fontWeight: '700', color: colors.text },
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
  error: { fontSize: 13, color: colors.error },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: { minHeight: MIN_TOUCH, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: colors.border, justifyContent: 'center' },
  timeChip: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dayChip: { minWidth: MIN_TOUCH, minHeight: MIN_TOUCH, borderRadius: 999, borderWidth: 1, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  chipTextOn: { color: '#FFFFFF' },
  warn: { backgroundColor: colors.healthBox, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  warnText: { fontSize: 14, lineHeight: 20, color: colors.text },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  customText: { fontSize: 15, fontWeight: '600', color: colors.text },
  remove: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
});
