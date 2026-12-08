import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, radius, spacing } from '@/constants/theme';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { getLanguage, tr } from '@/i18n';
import { energyTarget } from '@/lib/energy';
import { formatNumber, roundKcal } from '@/lib/format';
import { buildReadyPlan, planSummary, READY_PLAN_IDS, type ReadyPlanId } from '@/lib/meal-plan/ready-plans';
import { validateProfile } from '@/lib/profile-validation';

const ICONS: Record<ReadyPlanId, IconName> = {
  classic: 'recipe',
  vegetarian: 'sparkles',
  highProtein: 'dumbbell',
  budget: 'cart',
  quick: 'bolt',
};
const BG: Record<ReadyPlanId, string> = {
  classic: colors.mint,
  vegetarian: colors.lavender,
  highProtein: colors.peach,
  budget: colors.mint,
  quick: colors.lavender,
};

/** Færdige kostplaner uden AI, skaleret til brugerens kalorietal (version 1.1). */
export default function ReadyPlansScreen() {
  const t = tr.readyPlans;
  const { values, activity, diet, eatingTimes } = useProfile();
  const { setPlan } = useMealPlan();
  const profile = validateProfile(values);
  const base = profile.ok ? energyTarget(profile.body, activity) : null;

  if (!profile.ok || base === null) {
    return (
      <Screen back backFallback="/plan" withTabBar={false} title={t.title}>
        <Text style={styles.intro}>{profile.ok ? tr.youth.noTarget : t.needProfile}</Text>
        {!profile.ok && <Button label={tr.plan.goToProfile} onPress={() => router.push('/profile-edit')} />}
      </Screen>
    );
  }

  const target = roundKcal(base);
  const lang = getLanguage();

  return (
    <Screen back backFallback="/plan" withTabBar={false} subtitle={t.eyebrow} title={t.title}>
      <Text style={styles.intro}>{t.intro(formatNumber(target))}</Text>

      {READY_PLAN_IDS.map((id) => {
        const plan = buildReadyPlan(id, target, diet, lang, eatingTimes);
        const sum = plan ? planSummary(plan) : null;
        return (
          <View key={id} style={[styles.card, { backgroundColor: BG[id] }, !plan && styles.disabled]}>
            <View style={styles.head}>
              <View style={styles.icon}>
                <Icon name={ICONS[id]} size={22} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.title}>{t.plans[id].title}</Text>
                {sum && <Text style={styles.meta}>{t.meta(formatNumber(sum.kcal), sum.proteinG)}</Text>}
              </View>
            </View>
            <Text style={styles.text}>{t.plans[id].text}</Text>
            {plan ? (
              <>
                <Text style={styles.dishes} numberOfLines={2}>
                  {plan.meals.map((m) => m.options[0].name).join(' · ')}
                </Text>
                <Button
                  label={t.choose}
                  variant="dark"
                  onPress={() => {
                    setPlan(plan);
                    router.replace({ pathname: '/plan', params: { view: 'plan' } });
                  }}
                />
              </>
            ) : (
              <Text style={styles.meta}>{t.notFitting}</Text>
            )}
          </View>
        );
      })}

      <View style={styles.better}>
        <Icon name="sparkles" size={20} />
        <Text style={styles.betterText}>{t.better}</Text>
      </View>
      <Text style={styles.note}>{t.note}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { fontSize: 15, lineHeight: 23, color: colors.textMuted },
  card: { borderRadius: radius.lg, padding: spacing.md, gap: 10 },
  disabled: { opacity: 0.6 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  icon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  title: { fontSize: 19, fontWeight: '700' },
  meta: { fontSize: 13, color: colors.textMuted },
  text: { fontSize: 14, lineHeight: 21, color: colors.text },
  dishes: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  better: { flexDirection: 'row', gap: 10, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, alignItems: 'flex-start' },
  betterText: { flex: 1, fontSize: 14, lineHeight: 21 },
  note: { fontSize: 13, color: colors.textMuted, textAlign: 'center' },
});
