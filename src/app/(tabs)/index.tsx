import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Button } from '@/components/ui/Button';
import { AiAvatar } from '@/components/AiAvatar';
import { isMinor } from '@/lib/age';
import { AdjustDayCard } from '@/components/AdjustDayCard';
import { GuideCard } from '@/components/GuideCard';
import { MotivationCard } from '@/components/MotivationCard';
import { useIdentity } from '@/hooks/useIdentity';
import { DiscoverCard } from '@/components/DiscoverCard';
import { StepsCard } from '@/components/StepsCard';
import { SleepCard } from '@/components/SleepCard';
import { MacroSummary } from '@/components/MacroSummary';
import { WeekStatusCard } from '@/components/WeekStatusCard';
import { KcalWeekCurve } from '@/components/KcalWeekCurve';
import { TrainingRingCard } from '@/components/TrainingRingCard';
import { MacroRing } from '@/components/ui/MacroRing';
import { StatChips } from '@/components/ui/StatChips';
import { VitaminsCard } from '@/components/VitaminsCard';
import { SportStrip } from '@/components/SportStrip';
import { WaterCard } from '@/components/WaterCard';
import { useWater } from '@/hooks/useWater';
import { getNumberLocale } from '@/lib/format';
import { formatLiters } from '@/lib/water';
import { sleepRangeHours } from '@/lib/sleep';
import { waterGoalMl } from '@/lib/water';
import { useStepBurn } from '@/hooks/useSteps';
import { Screen } from '@/components/ui/Screen';
import { LiveLogo } from '@/components/LiveLogo';
import { Text } from '@/components/ui/Text';
import { LivePhoto } from '@/components/ui/LivePhoto';
import { dayPhotos, sportPhoto, type Photo } from '@/constants/photos';
import { colors, MIN_TOUCH, radius, shadow, spacing } from '@/constants/theme';
import { useFoodLog } from '@/context/FoodLogContext';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { useCountUp } from '@/hooks/useCountUp';
import { useStreak } from '@/hooks/useStreak';
import { tr } from '@/i18n';
import { getAiConnection } from '@/lib/ai/key-store';
import { energyTarget } from '@/lib/energy';
import { sumEntries } from '@/lib/food-log/food-log';
import { formatNumber, roundKcal } from '@/lib/format';
import { validateProfile } from '@/lib/profile-validation';
import { estimateMinutes, nextPlanDay, type PlanDay } from '@/lib/training/plan';
import { sumBurned } from '@/lib/training/training';

const t = tr.home;
const WATER_BLUE = colors.water;

function timeOfDay(): 'morning' | 'day' | 'evening' {
  const h = new Date().getHours();
  return h < 10 ? 'morning' : h < 17 ? 'day' : 'evening';
}

/** Forsiden "Din dag": hvor langt du er, dit næste skridt og hurtige måder at logge på. */
export default function HomeScreen() {
  const { values, activity, sports } = useProfile();
  const { entries: food } = useFoodLog();
  const { entries: workouts, plan, active, loadRecentStrength, revision } = useTraining();
  const streak = useStreak();
  const stepBurn = useStepBurn();
  const { plan: mealPlan } = useMealPlan();
  const waterMl = useWater();
  const identity = useIdentity();
  const profile = validateProfile(values);
  const ageYears = profile.ok ? profile.body.ageYears : null;

  const [hasAi, setHasAi] = useState(true);
  useFocusEffect(
    useCallback(() => {
      getAiConnection().then((c) => setHasAi(c !== null));
    }, []),
  );

  const [next, setNext] = useState<{ day: PlanDay; index: number } | null>(null);
  useEffect(() => {
    if (!plan) {
      setNext(null);
      return;
    }
    loadRecentStrength().then((history) => {
      const day = nextPlanDay(plan, history);
      setNext({ day, index: plan.days.findIndex((d) => d.id === day.id) });
    });
  }, [plan, revision, loadRecentStrength]);

  const eaten = sumEntries(food);
  const burned = sumBurned(workouts).kcal + stepBurn.extraKcal;
  // Under 18: intet kaloriemål – i stedet et kort med dagens energi (se lib/age.ts).
  const minor = profile.ok && isMinor(profile.body.ageYears);
  const base = profile.ok ? energyTarget(profile.body, activity) : null;
  const target = base === null ? null : roundKcal(base + burned);
  const left = target === null ? 0 : target - eaten.kcal;
  const animatedEaten = useCountUp(eaten.kcal);
  const waterGoal = waterGoalMl(profile.ok ? profile.body : null);
  const liters = (ml: number) => formatLiters(ml, getNumberLocale());
  const ratio = target ? eaten.kcal / target : 0;
  const status = left < 0 ? t.status.over : ratio < 0.4 ? t.status.start : ratio < 0.75 ? t.status.half : t.status.almost;

  return (
    <Screen
      subtitle={identity.name.trim() ? tr.identity.greetName(t.greeting(timeOfDay()), identity.name.trim()) : t.greeting(timeOfDay())}
      title={t.title}
      leading={<LiveLogo size={52} />}
      right={streak > 0 ? <StreakChip days={streak} /> : undefined}
    >
      <MotivationCard streak={streak} trainedToday={workouts.length > 0} />
      <WeekStatusCard />
      <GuideCard
        ageYears={profile.ok ? profile.body.ageYears : null}
        profileOk={profile.ok}
        hasSport={sports.length > 0}
        hasTrainingPlan={plan !== null}
        hasAi={hasAi}
        hasMealPlan={mealPlan !== null}
        hasFoodToday={food.length > 0}
      />
      {target !== null ? (
        <View style={styles.ringCard}>
          <MacroRing
            eaten={eaten}
            target={target}
            label={tr.ringView.today}
            value={formatNumber(animatedEaten)}
            caption={left >= 0 ? tr.ringView.of(formatNumber(target)) : tr.ringView.over(formatNumber(-left))}
            warn={left < 0}
            accessibilityLabel={tr.ringView.a11y(eaten.kcal, target)}
          />
          <Text style={styles.status}>{status}</Text>
          <StatChips
            items={[
              { value: String(streak), label: tr.ringView.chips.streak, color: '#B4542A' },
              { value: formatNumber(burned), label: tr.ringView.chips.burned },
              { value: liters(waterMl), label: tr.ringView.chips.water, color: WATER_BLUE },
              { value: String(workouts.reduce((sum, w) => sum + w.minutes, 0)), label: tr.ringView.chips.minutes },
            ]}
          />
          <KcalWeekCurve todayKcal={eaten.kcal} target={target} />
        </View>
      ) : null}
      {target !== null && <AdjustDayCard eaten={eaten} hasAi={hasAi} />}
      <TrainingRingCard />
      {target !== null ? null : minor ? (
        <View style={styles.card}>
          <Text style={styles.cardTitle}>{tr.youth.title}</Text>
          <RingStat color={colors.ringStart} label={t.eaten} value={formatNumber(eaten.kcal)} extra="kcal" />
          <RingStat color={colors.burn} label={t.burned} value={formatNumber(burned)} extra="kcal" />
          <RingStat color={WATER_BLUE} label={tr.water.short} value={liters(waterMl)} extra={t.of(`${liters(waterGoal)} l`)} />
          <Text style={styles.cardText}>{tr.youth.text}</Text>
          <MacroSummary totals={eaten} />
        </View>
      ) : (
        <View style={[styles.card, styles.center]}>
          <Text style={styles.cardTitle}>{t.getStartedTitle}</Text>
          <Text style={styles.cardText}>{t.getStartedText}</Text>
          <Link href="/plan" asChild>
            <Button label={t.getStarted} style={styles.full} />
          </Link>
        </View>
      )}

      <WaterCard goalMl={waterGoal} />
      <SleepCard range={sleepRangeHours(profile.ok ? profile.body.ageYears : null)} />
      <VitaminsCard />
      <StepsCard />

      <Text style={styles.eyebrowDark} accessibilityRole="header">
        {t.nextStep.toUpperCase()}
      </Text>
      {active ? (
        <PhotoCard
          photo={dayPhotos(plan?.days.find((d) => d.id === active.planDayId) ?? { id: '', name: active.dayName }, plan?.sport, ageYears, values.sex, 0)}
          href="/workout"
          eyebrow={tr.trainingPlan.activeBanner(active.dayName).toUpperCase()}
          title={active.dayName}
          meta=""
          action={tr.trainingPlan.continue}
        />
      ) : next ? (
        <PhotoCard
          // Foto efter planens sport og brugerens alder. +1, så Din dag ikke viser samme foto som Træning.
          photo={dayPhotos(next.day, plan?.sport, ageYears, values.sex, next.index)}
          href={{ pathname: '/workout', params: { day: next.day.id } }}
          eyebrow={t.nextSession}
          title={next.day.name}
          meta={t.sessionMeta(next.day.exercises.length, estimateMinutes(next.day))}
          action={t.start}
        />
      ) : (
        <PhotoCard
          photo={sportPhoto(sports[0], ageYears, 1)}
          href={{ pathname: '/training', params: { view: 'plan' } }}
          eyebrow={tr.training.title.toUpperCase()}
          title={t.getPlanTitle}
          meta={t.getPlanText}
          action={t.seePlans}
        />
      )}
      <SportStrip sports={sports} ageYears={ageYears} />

      <Text style={styles.eyebrowDark} accessibilityRole="header">
        {t.quickLog.toUpperCase()}
      </Text>
      <Link href={{ pathname: '/coach', params: { mode: 'log', photo: 'camera' } }} asChild>
        <Pressable accessibilityRole="button" style={styles.photoButton}>
          <QuickIcon name="photo" color="#FFFFFF" />
          <Text style={styles.photoButtonText}>{t.photoFood}</Text>
        </Pressable>
      </Link>
      <View style={styles.quickRow}>
        <QuickAction href={{ pathname: '/plan', params: { view: 'log' } }} label={t.writeFood} icon="food" />
        <QuickAction href="/coach" label={t.askCoach} icon="coach" />
      </View>

      <DiscoverCard minor={minor} hasAi={hasAi} hasMealPlan={mealPlan !== null} />

      {!hasAi && (
        <View style={styles.aiCard}>
          <View style={styles.aiHead}>
            <AiAvatar size={44} />
            <Text style={[styles.cardTitleLeft, styles.flex1]}>{tr.ai.homeTitle}</Text>
          </View>
          <Text style={styles.cardTextLeft}>{tr.ai.homeText}</Text>
          <Link href="/ai" asChild>
            <Button label={tr.ai.homeButton} variant="dark" />
          </Link>
        </View>
      )}
    </Screen>
  );
}

function StreakChip({ days }: { days: number }) {
  return (
    <View style={styles.streak} accessible accessibilityLabel={t.streak(days)}>
      <Svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke={colors.gold} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M12 3c1 3 4 4.5 4 8a4 4 0 0 1-8 0c0-2 1-3 1-3s1 1.5 2 1.5c0-2.5-1-4.5 1-6.5z" />
      </Svg>
      <Text style={styles.streakText}>{t.streak(days)}</Text>
    </View>
  );
}

type IconName = 'food' | 'training' | 'photo' | 'coach';

function QuickIcon({ name, color = colors.ink }: { name: IconName; color?: string }) {
  const common = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: color, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  if (name === 'food')
    return (
      <Svg {...common}>
        <Path d="M7 3v8a2 2 0 0 0 2 2v8M7 3v4M11 3v4a4 4 0 0 1-4 4M17 3c-2 2-2 6 0 8v10" />
      </Svg>
    );
  if (name === 'training')
    return (
      <Svg {...common}>
        <Path d="M6 9v6M18 9v6M3 11v2M21 11v2M6 12h12" />
      </Svg>
    );
  if (name === 'photo')
    return (
      <Svg {...common}>
        <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
        <Circle cx={12} cy={13} r={3.5} />
      </Svg>
    );
  return (
    <Svg {...common}>
      <Path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z" />
    </Svg>
  );
}

function QuickAction({ href, label, icon }: { href: Href; label: string; icon: IconName }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="button" style={styles.quick}>
        {icon === 'coach' ? <AiAvatar size={36} /> : <QuickIcon name={icon} />}
        <Text style={styles.quickText}>{label}</Text>
      </Pressable>
    </Link>
  );
}

function PhotoCard(props: { photo: Photo | Photo[]; href: Href; eyebrow: string; title: string; meta: string; action: string }) {
  const photos = Array.isArray(props.photo) ? props.photo : [props.photo];
  return (
    <Link href={props.href} asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={`${props.title}. ${props.meta}`} style={styles.photoCard}>
        <LivePhoto photos={photos} />
        <LinearGradient
          colors={['rgba(21,25,28,0.9)', 'rgba(21,25,28,0.55)', 'rgba(21,25,28,0.1)']}
          start={{ x: 0, y: 0.5 }}
          end={{ x: 1, y: 0.5 }}
          style={StyleSheet.absoluteFill}
        />
        <View style={styles.photoContent}>
          <View>
            <Text style={styles.eyebrow}>{props.eyebrow}</Text>
            <Text style={styles.photoTitle}>{props.title}</Text>
            {props.meta !== '' && <Text style={styles.photoMeta}>{props.meta}</Text>}
          </View>
          <View style={styles.startButton}>
            <Svg width={12} height={12} viewBox="0 0 24 24" fill="#15191C">
              <Path d="M7 4l13 8-13 8z" />
            </Svg>
            <Text style={styles.startText}>{props.action}</Text>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

/** Spist / forbrændt med farveprik – samme farver som i ringen. */
function RingStat({ color, label, value, extra }: { color: string; label: string; value: string; extra: string }) {
  return (
    <View style={styles.statRow} accessible accessibilityLabel={`${label}: ${value} ${extra}`}>
      <View style={[styles.dot, { backgroundColor: color }]} />
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>
        {value} <Text style={styles.statExtra}>{extra}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  aiHead: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  flex1: { flex: 1 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 10, height: 10, borderRadius: 3 },
  statLabel: { fontSize: 13, color: colors.textMuted },
  statValue: { fontSize: 15, fontWeight: '700', color: colors.text },
  statExtra: { fontSize: 12, fontWeight: '400', color: colors.textMuted },
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm, ...shadow },
  center: { alignItems: 'center' },
  small: { fontSize: 12, color: colors.textMuted },
  cardTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  cardText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  full: { alignSelf: 'stretch' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.accent },
  streakText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  ringCard: { alignItems: 'center', gap: spacing.md, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, ...shadow },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  ringText: { flex: 1, gap: 4 },
  status: { fontSize: 16, fontWeight: '600' },
  muted: { fontSize: 13, color: colors.textMuted, lineHeight: 19 },
  eyebrowDark: { fontSize: 13, fontWeight: '700', letterSpacing: 0.6, color: colors.textMuted, marginTop: 4 },
  photoButton: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 16, borderRadius: 18, backgroundColor: colors.accent },
  photoButtonText: { fontSize: 15, fontWeight: '600', color: '#FFFFFF' },
  quickRow: { flexDirection: 'row', gap: 8 },
  quick: { flex: 1, minHeight: 52, borderRadius: 18, backgroundColor: colors.card, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 8 },
  quickText: { fontSize: 14, fontWeight: '600', flexShrink: 1 },
  photoCard: { minHeight: 180, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.ink },
  // Kortet vokser med teksten, så knappen aldrig bliver skåret af (lange titler, store skriftstørrelser).
  photoContent: { flex: 1, padding: 18, paddingRight: 72, gap: 14, justifyContent: 'space-between' },
  eyebrow: { fontSize: 12, fontWeight: '600', letterSpacing: 0.4, color: '#8CC3A6' },
  photoTitle: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  photoMeta: { fontSize: 13, color: '#D6DAD3' },
  startButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH, paddingHorizontal: 16, borderRadius: 14, backgroundColor: '#FFFFFF' },
  startText: { fontSize: 15, fontWeight: '600', color: '#15191C' },
  aiCard: { backgroundColor: colors.lavender, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  cardTitleLeft: { fontSize: 16, fontWeight: '700' },
  cardTextLeft: { fontSize: 14, color: colors.textMuted, lineHeight: 21 },
});
