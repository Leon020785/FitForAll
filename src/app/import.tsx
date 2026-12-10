import * as Clipboard from 'expo-clipboard';
import { formatEventDate } from '@/components/EventEditor';
import { addEvents } from '@/hooks/useEvents';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { useShareSettings } from '@/hooks/useShareSettings';
import { tr } from '@/i18n';
import { saveClientReport } from '@/lib/share/clients';
import { decodeShareCode } from '@/lib/share/code';
import { readPlanPayload, type ReceivedPlan } from '@/lib/share/plan-payload';
import { addSupplements } from '@/hooks/useSupplements';
import { isMinor } from '@/lib/age';
import { validateProfile } from '@/lib/profile-validation';
import { readReportPayload, type ClientReport } from '@/lib/share/report';
import { useMarkFeature } from '@/hooks/useDiscover';

type Result = { kind: 'plan'; plan: ReceivedPlan } | { kind: 'report'; report: ClientReport };
type ErrorKey = keyof typeof tr.share.errors;

/** Indsæt en kode: en plan fra træneren eller en rapport fra en klient. */
export default function ImportScreen() {
  useMarkFeature('import');
  const t = tr.share;
  const { diet, values } = useProfile();
  const profile = validateProfile(values);
  const minor = profile.ok && isMinor(profile.body.ageYears);
  const { setPlan: setTrainingPlan, plan: currentTraining } = useTraining();
  const { setPlan: setMealPlan, plan: currentMeal } = useMealPlan();
  const [settings, updateSettings] = useShareSettings();
  const [text, setText] = useState('');
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [done, setDone] = useState<string | null>(null);
  // Hvad der lige er taget i brug, så vi kan vise genveje til planen.
  const [applied, setApplied] = useState<{ training: boolean; meal: boolean; vitamins: boolean } | null>(null);

  const read = (value: string) => {
    setDone(null);
    setApplied(null);
    const decoded = decodeShareCode(value);
    if (!decoded.ok) {
      setResult(null);
      setError(decoded.error);
      return;
    }
    if (decoded.kind === 'plan') {
      const plan = readPlanPayload(decoded.data, diet);
      if (!plan) return setError('invalid');
      setError(null);
      setResult({ kind: 'plan', plan });
    } else {
      const report = readReportPayload(decoded.data);
      if (!report) return setError('invalid');
      setError(null);
      setResult({ kind: 'report', report });
    }
  };

  const paste = async () => {
    const value = await Clipboard.getStringAsync();
    setText(value);
    read(value);
  };

  const usePlan = (plan: ReceivedPlan) => {
    const apply = async () => {
      if (plan.training) setTrainingPlan(plan.training);
      if (plan.meal) setMealPlan(plan.meal);
      const vitamins = plan.supplements.length > 0;
      const added = vitamins ? await addSupplements(plan.supplements, 'trainer') : 0;
      const hasEvents = plan.events.length > 0;
      const eventsAdded = hasEvents ? await addEvents(plan.events, 'trainer') : 0;
      setApplied({ training: !!plan.training, meal: !!plan.meal, vitamins });
      setDone(
        [
          plan.training || plan.meal ? t.planUsed : '',
          vitamins ? tr.supplements.addedCount(added) : '',
          hasEvents ? tr.events.addedCount(eventsAdded) : '',
        ]
          .filter(Boolean)
          .join(' '),
      );
      setResult(null);
      setText('');
    };
    const replaces = (plan.training && currentTraining) || (plan.meal && currentMeal);
    if (!replaces) return apply();
    Alert.alert(t.usePlan, t.replaceWarning, [
      { text: t.cancel, style: 'cancel' },
      { text: t.usePlan, onPress: apply },
    ]);
  };

  const saveReport = async (report: ClientReport) => {
    if (!settings?.isTrainer) updateSettings({ isTrainer: true });
    await saveClientReport(report);
    setDone(t.clientSaved);
    setResult(null);
    setText('');
    router.push({ pathname: '/client', params: { id: report.clientId } });
  };

  return (
    <Screen title={t.importTitle} back backFallback={{ pathname: '/coach', params: { view: 'trainer' } }} withTabBar={false}>
      <Text style={styles.text}>{t.pasteHint}</Text>
      <Button label={t.paste} onPress={paste} />
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t.inputPlaceholder}
        placeholderTextColor={colors.textMuted}
        multiline
        accessibilityLabel={t.inputPlaceholder}
        style={styles.input}
      />
      {text.trim() !== '' && !result && <Button label={t.read} variant="outline" onPress={() => read(text)} />}

      {error && (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {t.errors[error]}
        </Text>
      )}
      {done && (
        <Text style={styles.done} accessibilityLiveRegion="polite">
          {done}
        </Text>
      )}

      {applied?.training && (
        <Button label={tr.share.openTraining} onPress={() => router.push({ pathname: '/training', params: { view: 'plan' } })} />
      )}
      {applied?.meal && <Button label={tr.share.openMeal} variant="outline" onPress={() => router.push('/plan')} />}
      {applied?.vitamins && <Button label={tr.supplements.open} variant="outline" onPress={() => router.push('/vitamins')} />}

      {result?.kind === 'plan' && (
        <View style={styles.card}>
          <Text style={styles.title}>{t.planFrom(result.plan.from || t.unknownSender)}</Text>
          {result.plan.training && (
            <Text style={styles.text}>
              {t.trainingPreview(result.plan.training.name, result.plan.training.days.length, result.plan.training.daysPerWeek)}
            </Text>
          )}
          {result.plan.training?.days.map((d) => (
            <Text key={d.id} style={styles.small}>
              • {d.name}: {d.exercises.map((e) => e.name).join(', ')}
            </Text>
          ))}
          {result.plan.meal && (
            <Text style={styles.text}>{t.mealPreview(result.plan.meal.meals.length, result.plan.meal.targetKcal)}</Text>
          )}
          {result.plan.supplements.length > 0 && (
            <>
              <Text style={styles.text}>{tr.supplements.received(result.plan.supplements.length)}</Text>
              {result.plan.supplements.map((v, i) => (
                <Text key={`${v.name}-${i}`} style={styles.small}>
                  • {v.name}
                  {v.amount ? ` (${v.amount})` : ''} – {tr.supplements.times[v.time]}
                </Text>
              ))}
              {minor && <Text style={styles.small}>{tr.supplements.minorNote}</Text>}
            </>
          )}
          {result.plan.events.length > 0 && (
            <>
              <Text style={styles.text}>{tr.events.received(result.plan.events.length)}</Text>
              {result.plan.events.map((e, i) => (
                <Text key={`${e.date}-${i}`} style={styles.small}>
                  • {formatEventDate(e.date)} · {e.time ?? tr.events.allDay} · {e.title}
                </Text>
              ))}
            </>
          )}
          {result.plan.removedDishes > 0 && <Text style={styles.small}>{t.mealRemoved(result.plan.removedDishes)}</Text>}
          {result.plan.note !== '' && (
            <View style={styles.note}>
              <Text style={styles.small}>{t.noteFrom}</Text>
              <Text style={styles.text}>{result.plan.note}</Text>
            </View>
          )}
          <Button label={t.usePlan} onPress={() => usePlan(result.plan)} />
        </View>
      )}

      {result?.kind === 'report' && (
        <View style={styles.card}>
          <Text style={styles.title}>{t.reportFrom(result.report.name, result.report.days, result.report.createdDate)}</Text>
          {!settings?.isTrainer && <Text style={styles.small}>{t.becomeTrainer}</Text>}
          <Button label={t.saveClient} onPress={() => saveReport(result.report)} />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  input: { minHeight: 96, maxHeight: 180, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.border, padding: 14, fontSize: 14, color: colors.text, backgroundColor: colors.card, textAlignVertical: 'top' },
  error: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.error },
  done: { fontSize: 15, fontWeight: '700', color: colors.accentDark },
  card: { backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  title: { fontSize: 18, fontWeight: '700', color: colors.text },
  note: { backgroundColor: colors.card, borderRadius: radius.sm, padding: 12, gap: 2 },
});
