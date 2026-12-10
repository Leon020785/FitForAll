import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, Share, StyleSheet, TextInput, View } from 'react-native';

import { EventEditor, formatEventDate, shiftDate } from '@/components/EventEditor';
import { SupplementEditor } from '@/components/SupplementEditor';
import { Icon } from '@/components/ui/Icon';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useMealPlan } from '@/context/MealPlanContext';
import { useTraining } from '@/context/TrainingContext';
import { useShareSettings } from '@/hooks/useShareSettings';
import { tr } from '@/i18n';
import { todayKey } from '@/lib/food-log/food-log';
import type { MealPlan } from '@/lib/meal-plan/types';
import { loadClients } from '@/lib/share/clients';
import { encodeShareCode } from '@/lib/share/code';
import { loadLibrary, removeFromLibrary, saveLibrary, storeInLibrary, toggleFavorite, type PlanLibrary } from '@/lib/share/library';
import { recordSent } from '@/lib/share/history';
import { buildPlanPayload } from '@/lib/share/plan-payload';
import type { EventInput } from '@/lib/events';
import type { SupplementInput } from '@/lib/supplements';
import type { TrainingPlan } from '@/lib/training/plan';

/** Valg pr. slags: ingen, din nuværende plan eller en gemt plan (id). */
type Choice = 'none' | 'current' | string;

/**
 * "Del planen med en klient": vælg træningsplan og/eller kostplan – din nuværende,
 * en tidligere gemt, eller lav en ny med AI – og del den som kode.
 * Params: client (klient-id), training / meal (id på gemt plan, der skal være valgt).
 */
export default function SharePlanScreen() {
  const t = tr.share;
  const params = useLocalSearchParams<{ client?: string; training?: string; meal?: string }>();
  const { plan: ownTraining } = useTraining();
  const { plan: ownMeal } = useMealPlan();
  const [settings] = useShareSettings();
  const [lib, setLib] = useState<PlanLibrary>({ training: [], meal: [] });
  const [clientName, setClientName] = useState<string | null>(null);
  const [trainingChoice, setTrainingChoice] = useState<Choice>(params.training ?? (ownTraining ? 'current' : 'none'));
  const [mealChoice, setMealChoice] = useState<Choice>(params.meal ?? (params.training ? 'none' : ownMeal ? 'current' : 'none'));
  const [note, setNote] = useState('');
  const [supplements, setSupplements] = useState<SupplementInput[]>([]);
  const [events, setEvents] = useState<EventInput[]>([]);
  const [addingEvent, setAddingEvent] = useState(false);

  // Biblioteket genindlæses, når man kommer tilbage fra AI'en med en ny plan.
  useFocusEffect(
    useCallback(() => {
      loadLibrary().then(setLib);
    }, []),
  );
  useEffect(() => {
    if (params.training) setTrainingChoice(params.training);
    if (params.meal) setMealChoice(params.meal);
  }, [params.training, params.meal]);
  useEffect(() => {
    if (!params.client) return setClientName(null);
    loadClients().then((list) => setClientName(list.find((c) => c.clientId === params.client)?.name ?? null));
  }, [params.client]);

  const pickTraining = (c: Choice): TrainingPlan | null =>
    c === 'none' ? null : c === 'current' ? ownTraining : (lib.training.find((s) => s.id === c)?.plan ?? null);
  const pickMeal = (c: Choice): MealPlan | null =>
    c === 'none' ? null : c === 'current' ? ownMeal : (lib.meal.find((s) => s.id === c)?.plan ?? null);
  const training = pickTraining(trainingChoice);
  const meal = pickMeal(mealChoice);

  const share = async () => {
    const today = todayKey();
    // Det, der deles, huskes under "Mine planer", så det kan genbruges.
    if (training) await storeInLibrary('training', training, training.name, today, clientName ?? undefined).catch(() => undefined);
    if (meal) await storeInLibrary('meal', meal, `${t.includeMeal} ${meal.targetKcal} kcal`, today, clientName ?? undefined).catch(() => undefined);
    const payload = buildPlanPayload(settings?.myName || '', note, training, meal, supplements, events);
    const name = [training?.name, meal && t.includeMeal, supplements.length > 0 && tr.supplements.shareName, events.length > 0 && tr.events.shareName]
      .filter(Boolean)
      .join(' + ');
    const res = await Share.share({ message: t.planMessage(settings?.myName || t.unknownSender, name) + encodeShareCode('plan', payload) });
    if (res.action !== Share.dismissedAction)
      await recordSent({
        kind: 'plan',
        planNames: [
          training?.name,
          meal && `${t.includeMeal} ${meal.targetKcal} kcal`,
          supplements.length > 0 && `${supplements.length} ${tr.supplements.shareName}`,
          events.length > 0 && `${events.length} ${tr.events.shareName}`,
        ].filter((x): x is string => !!x),
        ...(clientName ? { to: clientName } : {}),
      });
    loadLibrary().then(setLib);
  };

  const remove = (kind: keyof PlanLibrary, id: string) =>
    Alert.alert(t.deletePlan, t.deletePlanConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.remove,
        style: 'destructive',
        onPress: async () => {
          const next = removeFromLibrary(lib, kind, id);
          setLib(next);
          await saveLibrary(next);
          if (kind === 'training' && trainingChoice === id) setTrainingChoice('none');
          if (kind === 'meal' && mealChoice === id) setMealChoice('none');
        },
      },
    ]);

  const aiParams = params.client ? { client: params.client } : {};
  const pw = tr.planWriter;
  const star = async (kind: keyof PlanLibrary, id: string) => {
    const next = toggleFavorite(lib, kind, id);
    setLib(next);
    await saveLibrary(next);
  };
  const edit = (kind: 'meal' | 'training', id: string) => router.push({ pathname: '/plan-writer', params: { kind, id, ...aiParams } });

  return (
    <Screen title={clientName ? t.shareWith(clientName) : t.sharePlanTitle} back backFallback={{ pathname: '/coach', params: { view: 'trainer' } }} withTabBar={false}>
      {/* Først: hvordan træneren vil lave planen */}
      <Text style={styles.section} accessibilityRole="header">
        {pw.howTitle}
      </Text>
      <WayCard
        icon="sparkles"
        title={pw.aiCardTitle}
        hint={pw.aiCardHint}
        onTraining={() => router.push({ pathname: '/coach', params: { mode: 'trainerplan', ...aiParams } })}
        onMeal={() => router.push({ pathname: '/coach', params: { mode: 'trainermeal', ...aiParams } })}
      />
      <WayCard
        icon="edit"
        title={pw.selfCardTitle}
        hint={pw.selfCardHint}
        onTraining={() => router.push({ pathname: '/plan-writer', params: { kind: 'training', ...aiParams } })}
        onMeal={() => router.push({ pathname: '/plan-writer', params: { kind: 'meal', ...aiParams } })}
      />

      <Text style={styles.section} accessibilityRole="header">
        {pw.previousTitle}
      </Text>
      <Text style={styles.small}>{pw.previousHint}</Text>

      {/* Træningsplan */}
      <Text style={styles.section} accessibilityRole="header">
        {t.libTraining}
      </Text>
      <Option label={t.noneOption} on={trainingChoice === 'none'} onPress={() => setTrainingChoice('none')} />
      {ownTraining && (
        <Option
          label={t.currentPlan(ownTraining.name)}
          hint={tr.trainingPlan.perWeek(ownTraining.daysPerWeek)}
          on={trainingChoice === 'current'}
          onPress={() => setTrainingChoice('current')}
        />
      )}
      {lib.training.map((s) => (
        <Option
          key={s.id}
          label={s.name}
          hint={`${t.savedLine(s.savedAt, s.forClient ?? '')} · ${tr.trainingPlan.perWeek(s.plan.daysPerWeek)}`}
          on={trainingChoice === s.id}
          onPress={() => setTrainingChoice(s.id)}
          onLongPress={() => remove('training', s.id)}
          favorite={!!s.favorite}
          onFavorite={() => star('training', s.id)}
          onEdit={() => edit('training', s.id)}
        />
      ))}

      {/* Kostplan */}
      <Text style={styles.section} accessibilityRole="header">
        {t.libMeal}
      </Text>
      <Option label={t.noneOption} on={mealChoice === 'none'} onPress={() => setMealChoice('none')} />
      {ownMeal && (
        <Option
          label={t.currentMeal}
          hint={t.mealPreview(ownMeal.meals.length, ownMeal.targetKcal)}
          on={mealChoice === 'current'}
          onPress={() => setMealChoice('current')}
        />
      )}
      {lib.meal.map((s) => (
        <Option
          key={s.id}
          label={s.name}
          hint={`${t.savedLine(s.savedAt, s.forClient ?? '')} · ${t.mealPreview(s.plan.meals.length, s.plan.targetKcal)}`}
          on={mealChoice === s.id}
          onPress={() => setMealChoice(s.id)}
          onLongPress={() => remove('meal', s.id)}
          favorite={!!s.favorite}
          onFavorite={() => star('meal', s.id)}
          onEdit={() => edit('meal', s.id)}
        />
      ))}

      {/* Vitaminer */}
      <Text style={styles.section} accessibilityRole="header">
        {tr.supplements.trainerSection}
      </Text>
      <Text style={styles.small}>{tr.supplements.trainerHint}</Text>
      <SupplementEditor value={supplements} onChange={setSupplements} />

      <Text style={styles.section} accessibilityRole="header">
        {tr.events.trainerSection}
      </Text>
      <Text style={styles.small}>{tr.events.trainerHint}</Text>
      {events.map((e, i) => (
        <View key={`${e.date}-${e.time}-${i}`} style={styles.eventRow}>
          <Text style={styles.eventText}>
            {formatEventDate(e.date)} · {e.time ?? tr.events.allDay} · {e.title}
          </Text>
          <Pressable
            onPress={() => setEvents(events.filter((_, j) => j !== i))}
            accessibilityRole="button"
            accessibilityLabel={tr.events.remove(e.title)}
            style={styles.eventRemove}
          >
            <Icon name="close" size={16} color={colors.textMuted} />
          </Pressable>
        </View>
      ))}
      {addingEvent ? (
        <EventEditor
          date={shiftDate(todayKey(), 1)}
          onCancel={() => setAddingEvent(false)}
          onSave={(e) => {
            setEvents([...events, e].slice(0, 30));
            setAddingEvent(false);
          }}
        />
      ) : (
        <Button label={tr.events.add} variant="outline" onPress={() => setAddingEvent(true)} />
      )}

      {/* Besked og deling */}
      <TextInput
        value={note}
        onChangeText={setNote}
        placeholder={t.notePlaceholder}
        placeholderTextColor={colors.textMuted}
        multiline
        maxLength={400}
        accessibilityLabel={t.notePlaceholder}
        style={styles.input}
      />
      {!settings?.myName && (
        <Pressable onPress={() => router.push('/coaching')} accessibilityRole="link" style={styles.link}>
          <View style={styles.flex}>
            <Text style={styles.linkText}>{t.myName}</Text>
            <Text style={styles.small}>{t.myNameHint}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      )}
      <Button label={t.shareButton} onPress={share} disabled={!training && !meal && supplements.length === 0 && events.length === 0} />
      <Text style={styles.small}>{t.privacy}</Text>
    </Screen>
  );
}

/** Én måde at lave planen på, med en knap til træning og en til kost. */
function WayCard({
  icon,
  title,
  hint,
  onTraining,
  onMeal,
}: {
  icon: 'sparkles' | 'edit';
  title: string;
  hint: string;
  onTraining: () => void;
  onMeal: () => void;
}) {
  return (
    <View style={styles.way}>
      <View style={styles.wayHead}>
        <Icon name={icon} size={22} color={colors.accentDark} />
        <Text style={styles.wayTitle}>{title}</Text>
      </View>
      <Text style={styles.small}>{hint}</Text>
      <View style={styles.wayButtons}>
        <Button label={tr.planWriter.trainingShort} icon="dumbbell" variant="outline" onPress={onTraining} style={styles.wayButton} accessibilityLabel={`${title}: ${tr.planWriter.trainingShort}`} />
        <Button label={tr.planWriter.mealShort} icon="recipe" variant="outline" onPress={onMeal} style={styles.wayButton} accessibilityLabel={`${title}: ${tr.planWriter.mealShort}`} />
      </View>
    </View>
  );
}

/** Ét valg (radioknap). Langt tryk på en gemt plan sletter den. Gemte planer har stjerne og "Ret". */
function Option({
  label,
  hint,
  on,
  onPress,
  onLongPress,
  favorite,
  onFavorite,
  onEdit,
}: {
  label: string;
  hint?: string;
  on: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  favorite?: boolean;
  onFavorite?: () => void;
  onEdit?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: on }}
      accessibilityHint={onLongPress ? tr.share.deletePlan : undefined}
      style={StyleSheet.flatten([styles.option, on && styles.optionOn])}
    >
      <View style={StyleSheet.flatten([styles.radio, on && styles.radioOn])}>{on && <View style={styles.dot} />}</View>
      <View style={styles.flex}>
        <Text style={styles.label}>{label}</Text>
        {hint ? <Text style={styles.small}>{hint}</Text> : null}
      </View>
      {onEdit && (
        <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel={tr.planWriter.editLabel(label)} style={styles.iconButton}>
          <Text style={styles.editText}>{tr.planWriter.edit}</Text>
        </Pressable>
      )}
      {onFavorite && (
        <Pressable
          onPress={onFavorite}
          accessibilityRole="button"
          accessibilityState={{ selected: !!favorite }}
          accessibilityLabel={favorite ? tr.planWriter.unfavorite(label) : tr.planWriter.favorite(label)}
          style={styles.iconButton}
        >
          <Icon name={favorite ? 'starFill' : 'star'} size={22} color={favorite ? colors.accent : colors.textMuted} />
        </Pressable>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  way: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  wayHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  wayTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  wayButtons: { flexDirection: 'row', gap: spacing.sm },
  wayButton: { flex: 1 },
  iconButton: { minWidth: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  editText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  section: { fontSize: 17, fontWeight: '700', color: colors.text, marginTop: spacing.sm },
  eventRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderRadius: radius.sm, paddingLeft: 14 },
  eventText: { flex: 1, fontSize: 15, color: colors.text },
  eventRemove: { width: MIN_TOUCH, height: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    minHeight: 56,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  optionOn: { borderColor: colors.accent },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  radioOn: { borderColor: colors.accent },
  dot: { width: 12, height: 12, borderRadius: 6, backgroundColor: colors.accent },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  input: {
    minHeight: 88,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.border,
    padding: 14,
    fontSize: 15,
    color: colors.text,
    backgroundColor: colors.card,
    textAlignVertical: 'top',
    marginTop: spacing.sm,
  },
  link: { minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  chevron: { fontSize: 22, fontWeight: '700', color: colors.accentDark },
  linkText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
});
