import { Link, Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { DaySummary } from '@/components/DaySummary';
import { MealCard } from '@/components/MealCard';
import { colors, MIN_TOUCH, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { da } from '@/i18n/da';
import { ChatError, pickModel, sendChat } from '@/lib/ai/chat';
import { buildCoachSystemPrompt } from '@/lib/ai/coach-prompt';
import { getAiConnection } from '@/lib/ai/key-store';
import { buildMealPlanRequest } from '@/lib/ai/meal-plan-prompt';
import { PROVIDERS } from '@/lib/ai/providers';
import { calculateTdee } from '@/lib/energy';
import { roundKcal } from '@/lib/format';
import { MealPlanParseError, parseMealPlan, sumSelected } from '@/lib/meal-plan/parse';
import { validateProfile } from '@/lib/profile-validation';

const t = da.plan;
type PlanError = 'no-ai' | 'invalid-key' | 'rate-limit' | 'network' | 'bad-plan' | 'unknown';

/** Dagens kostplan som flotte kort pr. måltid (US-11). */
export default function PlanScreen() {
  const { values, activity, diet } = useProfile();
  const { level } = useDetailLevel();
  const { plan, selected, setPlan, select } = useMealPlan();

  const [trainsToday, setTrainsToday] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<PlanError | null>(null);
  const [removed, setRemoved] = useState(0);
  const [providerLabel, setProviderLabel] = useState<string | null>(null);

  const profile = validateProfile(values);

  if (!profile.ok) {
    return (
      <View style={[styles.screen, styles.empty]}>
        <Stack.Screen options={{ title: t.title }} />
        <Text style={styles.emptyText}>{t.needProfile}</Text>
        <Link href="/" asChild>
          <Pressable accessibilityRole="button" style={styles.primaryButton}>
            <Text style={styles.primaryText}>{t.goToProfile}</Text>
          </Pressable>
        </Link>
      </View>
    );
  }

  const targetKcal = roundKcal(calculateTdee(profile.body, activity));

  const generate = async () => {
    setLoading(true);
    setError(null);
    try {
      const connection = await getAiConnection();
      if (!connection) {
        setError('no-ai');
        return;
      }
      setProviderLabel(PROVIDERS[connection.provider].label);
      const model = await pickModel(connection.provider, connection.apiKey);
      const system = buildCoachSystemPrompt({ body: profile.body, activity, diet, detailLevel: level });
      const request = buildMealPlanRequest(targetKcal, diet, trainsToday);
      const reply = await sendChat(
        connection.provider,
        connection.apiKey,
        model,
        system,
        [{ role: 'user', content: request }],
        { json: true, maxTokens: 6000 },
      );
      const parsed = parseMealPlan(reply, targetKcal, diet);
      setRemoved(parsed.removedOptions);
      setPlan(parsed.plan);
    } catch (e) {
      if (e instanceof ChatError) setError(e.code);
      else if (e instanceof MealPlanParseError) setError('bad-plan');
      else setError('unknown');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: t.title }} />
      <ScrollView
        style={styles.screen}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="automatic"
      >
        <Link href={{ pathname: '/coach', params: { mode: 'plan' } }} asChild>
          <Pressable accessibilityRole="button" style={styles.secondaryButton}>
            <Text style={styles.secondaryText}>💬 {t.talkToCoach}</Text>
          </Pressable>
        </Link>
        <Text style={styles.hint}>{t.orQuick}</Text>

        <View style={styles.trainRow}>
          <Text style={styles.label}>{t.trainsToday}</Text>
          <View style={styles.chipRow} accessibilityRole="radiogroup">
            {[true, false].map((value) => {
              const selectedChip = trainsToday === value;
              return (
                <Pressable
                  key={String(value)}
                  onPress={() => setTrainsToday(value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: selectedChip }}
                  style={[styles.chip, selectedChip && styles.chipSelected]}
                >
                  <Text style={[styles.chipText, selectedChip && styles.chipTextSelected]}>
                    {value ? t.yes : t.no}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Pressable
          onPress={generate}
          disabled={loading}
          accessibilityRole="button"
          style={[styles.primaryButton, loading && styles.disabled]}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" accessibilityLabel={t.generating} />
          ) : (
            <Text style={styles.primaryText}>{plan ? t.newPlan : t.makePlan}</Text>
          )}
        </Pressable>
        {loading && <Text style={styles.hint}>{t.generating}</Text>}

        {error === 'no-ai' && (
          <Link href="/ai" asChild>
            <Pressable accessibilityRole="button" style={styles.secondaryButton}>
              <Text style={styles.secondaryText}>{da.ai.openButton}</Text>
            </Pressable>
          </Link>
        )}
        {error && (
          <Text style={styles.error} accessibilityLiveRegion="polite">
            {t.errors[error]}
          </Text>
        )}

        {plan && (
          <>
            {providerLabel && <Text style={styles.via}>{da.coach.via(providerLabel)}</Text>}
            <DaySummary
              targetKcal={plan.targetKcal}
              totals={sumSelected(plan, selected)}
              detailLevel={level}
            />
            {removed > 0 && <Text style={styles.hint}>{t.removed(removed)}</Text>}
            {plan.meals.map((meal, i) => (
              <MealCard
                key={meal.slot}
                meal={meal}
                selectedIndex={selected[i] ?? 0}
                onSelect={(optionIndex) => select(i, optionIndex)}
                detailLevel={level}
              />
            ))}
            <Text style={styles.hint}>{t.estimateNote}</Text>
            <Link href="/coach" asChild>
              <Pressable accessibilityRole="button" style={styles.secondaryButton}>
                <Text style={styles.secondaryText}>{t.askCoach}</Text>
              </Pressable>
            </Link>
          </>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, gap: spacing.md, paddingBottom: 48 },
  empty: { padding: spacing.lg, gap: spacing.md, justifyContent: 'center' },
  emptyText: { fontSize: 16, lineHeight: 23, color: colors.textMuted, textAlign: 'center' },
  trainRow: { gap: spacing.sm },
  label: { fontSize: 16, fontWeight: '600', color: colors.text },
  chipRow: { flexDirection: 'row', gap: spacing.sm },
  chip: {
    minHeight: MIN_TOUCH,
    paddingHorizontal: 18,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#C9CEC6',
    backgroundColor: colors.card,
    justifyContent: 'center',
  },
  chipSelected: { borderColor: colors.accent, borderWidth: 2, backgroundColor: colors.accentTint },
  chipText: { fontSize: 15, color: colors.text },
  chipTextSelected: { fontWeight: '600', color: '#155C3B' },
  primaryButton: {
    minHeight: 56,
    borderRadius: 16,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { fontSize: 17, fontWeight: '600', color: '#FFFFFF' },
  secondaryButton: {
    minHeight: 52,
    borderRadius: 16,
    backgroundColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: { fontSize: 16, fontWeight: '600', color: '#FFFFFF' },
  disabled: { opacity: 0.7 },
  hint: { fontSize: 14, color: colors.textMuted, textAlign: 'center' },
  error: { fontSize: 15, color: '#B42318' },
  via: {
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: colors.accentTint,
    color: '#155C3B',
    fontSize: 13,
    fontWeight: '600',
  },
});
