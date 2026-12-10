import { Link } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, StyleSheet, TextInput, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Text } from '@/components/ui/Text';
import { colors, fonts, radius, spacing } from '@/constants/theme';
import { useDetailLevel } from '@/context/DetailLevelContext';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { ChatError, pickModel, streamChat } from '@/lib/ai/chat';
import { buildCoachSystemPrompt } from '@/lib/ai/coach-prompt';
import { getAiConnection } from '@/lib/ai/key-store';
import { buildRecipeRequest, parsePartialRecipeReply, parseRecipeReply, recipeCacheKey, recipeVideoUrl, type MealAdvice, type Recipe } from '@/lib/ai/meal-recipe';
import { getValue, setValue } from '@/lib/db';
import type { MealOption, MealSlot } from '@/lib/meal-plan/types';
import { validateProfile } from '@/lib/profile-validation';

const SCORE_COLOR = { great: colors.success, good: colors.success, ok: colors.fgGold, sometimes: colors.fgOrange };

/** "Opskrifter og råd fra coachen": 2 nemme opskrifter, en ærlig vurdering og ny opskrift efter ønske. */
export function MealRecipes({ option, slot, time }: { option: MealOption; slot: MealSlot; time?: string }) {
  const t = tr.mealRecipes;
  const { values, activity, diet, sports, eatingTimes } = useProfile();
  const { level } = useDetailLevel();
  const { plan: trainingPlan, entries: workoutsToday } = useTraining();
  const [advice, setAdvice] = useState<MealAdvice | null>(null);
  const [extra, setExtra] = useState<Recipe[]>([]);
  /** Opskrifter efter ønske, der er ved at blive skrevet (streaming). */
  const [draft, setDraft] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wish, setWish] = useState('');
  const key = recipeCacheKey(option);

  // Har brugeren hentet opskrifter før til samme ret, vises de med det samme (intet nyt AI-kald).
  useEffect(() => {
    setAdvice(null);
    setExtra([]);
    getValue(key)
      .then((raw) => {
        if (raw) setAdvice(parseRecipeReply(raw));
      })
      .catch(() => undefined);
  }, [key]);

  const ask = async (userWish?: string) => {
    setLoading(true);
    setError(null);
    try {
      const connection = await getAiConnection();
      if (!connection) {
        setError(t.noAi);
        return;
      }
      const profile = validateProfile(values);
      const system = buildCoachSystemPrompt({ body: profile.ok ? profile.body : null, activity, diet, detailLevel: level, sports, eatingTimes });
      const request = buildRecipeRequest(option, slot, time, {
        goal: trainingPlan ? tr.trainingPlan.goals[trainingPlan.goal] : null,
        trainsToday: workoutsToday.length > 0,
        wish: userWish,
      });
      const model = await pickModel(connection.provider, connection.apiKey);
      // Streaming: vurderingen og første opskrift vises, så snart de er skrevet – resten kommer bagefter.
      const reply = await streamChat(
        connection.provider,
        connection.apiKey,
        model,
        system,
        [{ role: 'user', content: request }],
        // Samme grænse som kostplanen: tænkende modeller bruger en del af den på at tænke.
        { json: true, maxTokens: 6000 },
        (soFar) => {
          const partial = parsePartialRecipeReply(soFar);
          if (!partial) return;
          if (userWish) setDraft(partial.recipes);
          else setAdvice(partial);
        },
      );
      setDraft([]);
      const parsed = parseRecipeReply(reply);
      if (!parsed) {
        setError(t.failed);
        return;
      }
      if (userWish) {
        setExtra((prev) => [...parsed.recipes, ...prev]);
        setWish('');
      } else {
        setAdvice(parsed);
        await setValue(key, reply).catch(() => undefined);
      }
    } catch (e) {
      // Vis den rigtige årsag (fx ingen penge på AI-kontoen) i stedet for en generel fejl.
      setError(e instanceof ChatError && e.code !== 'unknown' ? tr.coach.errors[e.code] : t.failed);
    } finally {
      setDraft([]);
      setLoading(false);
    }
  };

  const v = advice?.verdict;
  return (
    <View style={styles.wrap}>
      <Text style={styles.section}>{t.title}</Text>

      {!advice && !loading && <Button label={t.get} icon="sparkles" onPress={() => ask()} />}

      {v && (
        <View style={styles.verdict}>
          <View style={styles.row}>
            <Icon name="check" size={16} color={SCORE_COLOR[v.score]} />
            <Text style={[styles.score, { color: SCORE_COLOR[v.score] }]}>{t.scores[v.score]}</Text>
          </View>
          <Text style={styles.text}>{v.text}</Text>
          <View style={styles.timeBox}>
            <Text style={styles.timeTitle}>
              {t.bestTime} {t.times[v.bestTime]}
            </Text>
            {v.why ? <Text style={styles.small}>{v.why}</Text> : null}
          </View>
        </View>
      )}

      {draft.map((r, k) => (
        <RecipeCard key={`d-${k}-${r.title}`} recipe={r} badge={t.newBadge} />
      ))}
      {extra.map((r, k) => (
        <RecipeCard key={`x-${k}-${r.title}`} recipe={r} badge={t.newBadge} />
      ))}
      {advice?.recipes.map((r, k) => <RecipeCard key={`${k}-${r.title}`} recipe={r} />)}

      {loading && (
        <View style={styles.row} accessibilityLiveRegion="polite">
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.small}>{(advice?.recipes.length ?? 0) + draft.length > 0 ? t.loadingMore : t.loading}</Text>
        </View>
      )}
      {error && (
        <View style={styles.errorBox}>
          <Text style={styles.error}>{error}</Text>
          {error === t.noAi && (
            <Link href="/ai" asChild>
              <Button label={tr.ai.openButton} variant="dark" />
            </Link>
          )}
        </View>
      )}

      {advice && !loading && (
        <View style={styles.wishBox}>
          <Text style={styles.label} nativeID="wish-label">
            {t.wishLabel}
          </Text>
          <TextInput
            value={wish}
            onChangeText={setWish}
            placeholder={t.wishPlaceholder}
            placeholderTextColor={colors.textMuted}
            accessibilityLabelledBy="wish-label"
            multiline
            maxLength={300}
            style={styles.input}
          />
          <Button label={t.makeNew} icon="sparkles" variant="outline" disabled={!wish.trim() || loading} onPress={() => ask(wish)} />
        </View>
      )}
      {advice && <Text style={styles.note}>{t.note}</Text>}
    </View>
  );
}

function RecipeCard({ recipe, badge }: { recipe: Recipe; badge?: string }) {
  const t = tr.mealRecipes;
  return (
    <View style={styles.card}>
      {badge && <Text style={styles.badge}>{badge}</Text>}
      <Text style={styles.recipeTitle}>{recipe.title}</Text>
      <Text style={styles.small}>{t.minutes(recipe.minutes)}</Text>
      <Text style={styles.label}>{t.ingredients}</Text>
      {recipe.ingredients.map((x, k) => (
        <Text key={`i${k}`} style={styles.text}>
          {'•'} {x}
        </Text>
      ))}
      <Text style={styles.label}>{t.steps}</Text>
      {recipe.steps.map((s, k) => (
        <View key={`s${k}`} style={styles.step}>
          <View style={styles.num}>
            <Text style={styles.numText}>{k + 1}</Text>
          </View>
          <Text style={[styles.text, styles.flex]}>{s}</Text>
        </View>
      ))}
      <Button
        label={t.video}
        icon="play"
        variant="outline"
        onPress={() => Linking.openURL(recipeVideoUrl(recipe.title, t.videoQuery)).catch(() => undefined)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  section: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginTop: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  flex: { flex: 1 },
  verdict: { backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md, gap: 8 },
  score: { fontSize: 15, fontWeight: '700' },
  timeBox: { backgroundColor: colors.card, borderRadius: radius.sm, padding: 12, gap: 4 },
  timeTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  badge: { alignSelf: 'flex-start', fontSize: 11, fontWeight: '700', color: colors.accentDark, backgroundColor: colors.lavender, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  recipeTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  label: { fontSize: 14, fontWeight: '700', color: colors.text, marginTop: 6 },
  text: { fontSize: 15, lineHeight: 22, color: colors.text },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  step: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  num: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.lavender, alignItems: 'center', justifyContent: 'center', marginTop: 1 },
  numText: { fontSize: 13, fontWeight: '700', color: colors.accentDark },
  wishBox: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  input: {
    minHeight: 64,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    fontSize: 15,
    fontFamily: fonts.regular,
    color: colors.text,
    textAlignVertical: 'top',
  },
  errorBox: { gap: spacing.sm },
  error: { fontSize: 14, color: colors.error },
  note: { fontSize: 12, color: colors.textMuted },
});
