import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { CheckRow } from '@/components/ui/CheckRow';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useMealPlan } from '@/context/MealPlanContext';
import { useTraining } from '@/context/TrainingContext';
import { useShareSettings } from '@/hooks/useShareSettings';
import { tr } from '@/i18n';
import { encodeShareCode } from '@/lib/share/code';
import { getPendingClientPlan } from '@/lib/share/pending';
import { buildPlanPayload } from '@/lib/share/plan-payload';

/** Træneren deler en plan som kode. Med ?pending=1 deles planen, AI'en lige har lavet til en klient. */
export default function SharePlanScreen() {
  const t = tr.share;
  const { pending } = useLocalSearchParams<{ pending?: string }>();
  const clientPlan = pending === '1' ? getPendingClientPlan() : null;
  const { plan: ownTraining } = useTraining();
  const { plan: ownMeal } = useMealPlan();
  const [settings] = useShareSettings();

  const training = clientPlan?.training ?? ownTraining;
  const meal = clientPlan ? null : ownMeal;
  const [withTraining, setWithTraining] = useState(!!training);
  const [withMeal, setWithMeal] = useState(!clientPlan && !!meal);
  const [note, setNote] = useState('');

  const share = async () => {
    const payload = buildPlanPayload(settings?.myName || '', note, withTraining ? training : null, withMeal ? meal : null);
    const code = encodeShareCode('plan', payload);
    const name = [withTraining && training?.name, withMeal && t.includeMeal].filter(Boolean).join(' + ');
    await Share.share({ message: t.planMessage(settings?.myName || t.unknownSender, name) + code });
  };

  const nothing = !training && !meal;
  return (
    <Screen title={clientPlan ? t.shareWith(clientPlan.clientName) : t.sharePlanTitle} back backFallback="/coaching" withTabBar={false}>
      {nothing ? (
        <Text style={styles.text}>{t.noPlans}</Text>
      ) : (
        <>
          {training && (
            <CheckRow
              label={`${t.includeTraining}: ${training.name}`}
              hint={tr.trainingPlan.perWeek(training.daysPerWeek)}
              on={withTraining}
              onPress={() => setWithTraining((v) => !v)}
            />
          )}
          {meal && (
            <CheckRow
              label={t.includeMeal}
              hint={`${meal.meals.length} · ${meal.targetKcal} kcal`}
              on={withMeal}
              onPress={() => setWithMeal((v) => !v)}
            />
          )}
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
              <Text style={styles.linkText}>
                {t.myName}: {t.myNameHint} ›
              </Text>
            </Pressable>
          )}
          <Button label={t.shareButton} onPress={share} disabled={!withTraining && !withMeal} />
          <Text style={styles.small}>{t.privacy}</Text>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: 2 },
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  label: { fontSize: 15, fontWeight: '600', color: colors.text },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  input: { minHeight: 88, borderRadius: radius.sm, borderWidth: 1.5, borderColor: colors.border, padding: 14, fontSize: 15, color: colors.text, backgroundColor: colors.card, textAlignVertical: 'top' },
  link: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  linkText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
});
