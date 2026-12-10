import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { MealRecipes } from '@/components/MealRecipes';
import { SLOT_STYLE, SlotIcon } from '@/components/MealTimelineRow';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { foodPhoto } from '@/constants/photos';
import { MIN_TOUCH, colors, isDark, radius, spacing } from '@/constants/theme';
import { useMealPlan } from '@/context/MealPlanContext';
import { useMealEating } from '@/hooks/useMealEating';
import { tr } from '@/i18n';
import { useMealName } from '@/hooks/useMealName';
import { formatNumber } from '@/lib/format';
import { splitIngredient } from '@/lib/meal-plan/ingredients';

/** Detaljer for ét måltid: makroer, ingredienser i gram, byt ret og "spist". */
export default function MealScreen() {
  const { index } = useLocalSearchParams<{ index?: string }>();
  const { plan, selected, select } = useMealPlan();
  const { isEaten, toggle } = useMealEating();
  const mealName = useMealName();
  const t = tr.meal;

  const i = Number(index);
  const meal = plan && Number.isInteger(i) ? plan.meals[i] : undefined;
  if (!meal) {
    return (
      <Screen back backFallback="/plan" withTabBar={false}>
        <Text style={styles.muted}>{t.notFound}</Text>
      </Screen>
    );
  }

  const chosen = selected[i] ?? 0;
  const option = meal.options[chosen] ?? meal.options[0];
  const style = SLOT_STYLE[meal.slot];
  const eaten = isEaten(i);

  const stats = [
    { value: formatNumber(option.kcal), label: t.kcal },
    { value: `${option.proteinG} g`, label: t.protein },
    { value: `${option.carbsG} g`, label: t.carbs },
    { value: `${option.fatG} g`, label: t.fat },
  ];

  return (
    <Screen back backFallback="/plan" withTabBar={false}>
      <Image
        source={foodPhoto(i).source}
        contentPosition={foodPhoto(i).position}
        contentFit="cover"
        style={styles.photo}
        accessible={false}
      />
      <View style={[styles.hero, { backgroundColor: style.bg }]}>
        <View style={styles.heroIcon}>
          <SlotIcon slot={meal.slot} size={28} />
        </View>
        <Text style={[styles.slot, { color: style.fg }]}>
          {mealName(meal.slot, i, meal.title)}
          {meal.time ? ` · ${meal.time}` : ''} · {t.optionOf(chosen + 1, meal.options.length)}
        </Text>
        <Text style={styles.title}>{option.name}</Text>
      </View>

      <View style={styles.stats}>
        {stats.map((s) => (
          <View key={s.label} style={styles.stat}>
            <Text style={styles.statValue}>{s.value}</Text>
            <Text style={styles.statLabel}>{s.label}</Text>
          </View>
        ))}
      </View>

      <Text style={styles.section}>{t.ingredients}</Text>
      <View style={styles.card}>
        {option.ingredients.map((line, k) => {
          const parts = splitIngredient(line);
          return (
            <View key={`${line}-${k}`} style={[styles.ingredient, k > 0 && styles.divider]}>
              <Text style={styles.ingName}>{parts.name}</Text>
              {parts.amount ? <Text style={styles.ingAmount}>{parts.amount}</Text> : null}
            </View>
          );
        })}
      </View>

      {meal.options.length > 1 && (
        <>
          <Text style={styles.section}>{t.swapTo}</Text>
          <View style={styles.swaps}>
            {meal.options.map((o, k) =>
              k === chosen ? null : (
                <Pressable
                  key={`${o.name}-${k}`}
                  onPress={() => select(i, k)}
                  disabled={eaten}
                  accessibilityRole="button"
                  accessibilityState={{ disabled: eaten }}
                  accessibilityLabel={`${t.swapTo} ${o.name}`}
                  style={[styles.swap, eaten && styles.disabled]}
                >
                  <Text style={styles.swapName} numberOfLines={2}>
                    {o.name}
                  </Text>
                  <Text style={styles.swapMeta}>
                    {formatNumber(o.kcal)} kcal · P {o.proteinG} g
                  </Text>
                </Pressable>
              ),
            )}
          </View>
        </>
      )}

      <MealRecipes option={option} slot={meal.slot} time={meal.time} />

      <Button
        label={eaten ? t.eaten : t.markEaten}
        variant={eaten ? 'outline' : 'dark'}
        onPress={() => toggle(i)}
        style={styles.cta}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  muted: { color: colors.textMuted },
  photo: { height: 170, borderRadius: radius.lg, marginBottom: spacing.sm },
  hero: { borderRadius: radius.lg, padding: spacing.lg, gap: 6 },
  heroIcon: { width: 52, height: 52, borderRadius: 16, backgroundColor: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  slot: { fontSize: 13, fontWeight: '600' },
  title: { fontSize: 24, fontWeight: '700', lineHeight: 30 },
  stats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.sm, paddingVertical: 12, alignItems: 'center', gap: 2 },
  statValue: { fontSize: 17, fontWeight: '700' },
  statLabel: { fontSize: 12, color: colors.textMuted },
  section: { fontSize: 13, fontWeight: '600', color: colors.textMuted, marginTop: spacing.lg, marginBottom: spacing.sm },
  card: { backgroundColor: colors.card, borderRadius: radius.md, paddingHorizontal: spacing.md },
  ingredient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: MIN_TOUCH, paddingVertical: 10 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.divider },
  ingName: { flex: 1, fontSize: 15 },
  ingAmount: { fontSize: 15, fontWeight: '600' },
  swaps: { gap: spacing.sm },
  swap: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, minHeight: MIN_TOUCH, gap: 2 },
  swapName: { fontSize: 15, fontWeight: '600' },
  swapMeta: { fontSize: 12, color: colors.textMuted },
  disabled: { opacity: 0.5 },
  cta: { marginTop: spacing.lg },
});
