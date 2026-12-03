import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, useFocusEffect, type Href } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Button } from '@/components/ui/Button';
import { CalorieRing } from '@/components/ui/CalorieRing';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { trainingPhoto } from '@/constants/photos';
import { colors, MIN_TOUCH, pastels, radius, shadow, spacing } from '@/constants/theme';
import { useFoodLog } from '@/context/FoodLogContext';
import { useMealPlan } from '@/context/MealPlanContext';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { useCountUp } from '@/hooks/useCountUp';
import { useStreak } from '@/hooks/useStreak';
import { tr } from '@/i18n';
import { getAiConnection } from '@/lib/ai/key-store';
import { calculateTdee } from '@/lib/energy';
import { sumEntries, todayKey } from '@/lib/food-log/food-log';
import { formatNumber, roundKcal } from '@/lib/format';
import { validateProfile } from '@/lib/profile-validation';
import { addDays } from '@/lib/training/calendar';
import { estimateMinutes, nextPlanDay, type PlanDay } from '@/lib/training/plan';
import { sumBurned, type WorkoutEntry } from '@/lib/training/training';

const t = tr.home;

function timeOfDay(): 'morning' | 'day' | 'evening' {
  const h = new Date().getHours();
  return h < 10 ? 'morning' : h < 17 ? 'day' : 'evening';
}

/** Mandag i denne uge som "YYYY-MM-DD". */
function weekStart(today: string): string {
  const [y, m, d] = today.split('-').map(Number);
  const weekday = (new Date(y, m - 1, d).getDay() + 6) % 7;
  return addDays(today, -weekday);
}

/** Forsiden "Din dag": stime, kalorier, hurtigknapper, næste pas og ugen. */
export default function HomeScreen() {
  const { values, activity } = useProfile();
  const { plan: mealPlan, selected } = useMealPlan();
  const { entries: food } = useFoodLog();
  const { entries: workouts, plan, active, loadRange, loadRecentStrength, revision } = useTraining();
  const streak = useStreak();
  const profile = validateProfile(values);
  const today = todayKey();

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

  const [week, setWeek] = useState<WorkoutEntry[]>([]);
  const monday = weekStart(today);
  useEffect(() => {
    loadRange(monday, addDays(monday, 6)).then(setWeek);
  }, [monday, revision, loadRange]);

  const eaten = sumEntries(food);
  const burned = sumBurned(workouts).kcal;
  const target = profile.ok ? roundKcal(calculateTdee(profile.body, activity) + burned) : null;
  const left = target === null ? 0 : target - eaten.kcal;
  const animatedLeft = useCountUp(Math.abs(left));

  return (
    <Screen subtitle={t.greeting(timeOfDay())} title={t.title} right={streak > 0 ? <StreakChip days={streak} /> : undefined}>
      {target !== null ? (
        <View style={styles.ringCard}>
          <CalorieRing
            size={136}
            progress={eaten.kcal / target}
            value={formatNumber(animatedLeft)}
            caption={left >= 0 ? t.left : t.overBy}
            accessibilityLabel={`${tr.foodLog.a11yOf(eaten.kcal, target)}`}
          />
          <View style={styles.ringStats}>
            <RingStat color={colors.ringStart} label={t.eaten} value={formatNumber(eaten.kcal)} extra={t.of(formatNumber(target))} />
            <RingStat color={colors.burn} label={t.burned} value={formatNumber(burned)} extra="kcal" />
            <Text style={styles.small}>{t.proteinToday(eaten.proteinG)}</Text>
          </View>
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

      <View style={styles.quickRow}>
        <QuickAction href={{ pathname: '/plan', params: { view: 'log' } }} label={t.quick.food} bg={colors.lavender} icon="food" />
        <QuickAction href="/training" label={t.quick.training} bg={colors.peach} icon="training" />
        <QuickAction href={{ pathname: '/coach', params: { mode: 'log', photo: 'camera' } }} label={t.quick.photo} bg={colors.mint} icon="photo" />
        <QuickAction href="/coach" label={t.quick.coach} bg={colors.rose} icon="coach" />
      </View>

      {active ? (
        <PhotoCard
          photoIndex={0}
          href="/workout"
          eyebrow={tr.trainingPlan.activeBanner(active.dayName).toUpperCase()}
          title={active.dayName}
          meta=""
          action={tr.trainingPlan.continue}
        />
      ) : next ? (
        <PhotoCard
          // +1, så Din dag ikke viser samme foto som kortet i Træning.
          photoIndex={next.index + 1}
          href={{ pathname: '/workout', params: { day: next.day.id } }}
          eyebrow={t.nextSession}
          title={next.day.name}
          meta={t.sessionMeta(next.day.exercises.length, estimateMinutes(next.day))}
          action={t.start}
        />
      ) : (
        <PhotoCard
          photoIndex={1}
          href={{ pathname: '/training', params: { view: 'plan' } }}
          eyebrow={tr.training.title.toUpperCase()}
          title={t.getPlanTitle}
          meta={t.getPlanText}
          action={t.seePlans}
        />
      )}

      <WeekCard monday={monday} today={today} week={week} planned={plan?.daysPerWeek ?? null} />

      {!hasAi && (
        <View style={styles.aiCard}>
          <Text style={styles.cardTitleLeft}>✦ {tr.ai.homeTitle}</Text>
          <Text style={styles.cardTextLeft}>{tr.ai.homeText}</Text>
          <Link href="/ai" asChild>
            <Button label={tr.ai.homeButton} variant="dark" />
          </Link>
        </View>
      )}

      {mealPlan && (
        <>
          <View style={styles.sectionRow}>
            <Text style={styles.section} accessibilityRole="header">
              {t.todaysMeals}
            </Text>
            <Link href="/plan" asChild>
              <Pressable accessibilityRole="link" style={styles.seeAll}>
                <Text style={styles.seeAllText}>{t.seeAll}</Text>
              </Pressable>
            </Link>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.meals}>
            {mealPlan.meals.map((meal, i) => {
              const option = meal.options[selected[i] ?? 0] ?? meal.options[0];
              return (
                <View key={meal.slot} style={[styles.mealCard, { backgroundColor: pastels[i % pastels.length] }]}>
                  <Text style={styles.mealSlot}>
                    {tr.plan.slots[meal.slot]}
                    {meal.time ? ` · ${meal.time}` : ''}
                  </Text>
                  <Text style={styles.mealName} numberOfLines={3}>
                    {option.name}
                  </Text>
                  <Pill label={`${formatNumber(option.kcal)} kcal`} />
                </View>
              );
            })}
          </ScrollView>
        </>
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

function RingStat({ color, label, value, extra }: { color: string; label: string; value: string; extra: string }) {
  return (
    <View>
      <View style={styles.statLabelRow}>
        <View style={[styles.dot, { backgroundColor: color }]} />
        <Text style={styles.small}>{label}</Text>
      </View>
      <Text style={styles.statValue}>
        {value} <Text style={styles.small}>{extra}</Text>
      </Text>
    </View>
  );
}

type IconName = 'food' | 'training' | 'photo' | 'coach';

function QuickIcon({ name }: { name: IconName }) {
  const common = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: colors.ink, strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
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

function QuickAction({ href, label, bg, icon }: { href: Href; label: string; bg: string; icon: IconName }) {
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={label} style={styles.quick}>
        <View style={[styles.quickIcon, { backgroundColor: bg }]}>
          <QuickIcon name={icon} />
        </View>
        <Text style={styles.quickText} numberOfLines={1}>
          {label}
        </Text>
      </Pressable>
    </Link>
  );
}

function PhotoCard(props: { photoIndex: number; href: Href; eyebrow: string; title: string; meta: string; action: string }) {
  const photo = trainingPhoto(props.photoIndex);
  return (
    <Link href={props.href} asChild>
      <Pressable accessibilityRole="button" accessibilityLabel={`${props.title}. ${props.meta}`} style={styles.photoCard}>
        <Image source={photo.source} contentFit="cover" contentPosition={photo.position} style={StyleSheet.absoluteFill} />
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
            <Svg width={12} height={12} viewBox="0 0 24 24" fill={colors.ink}>
              <Path d="M7 4l13 8-13 8z" />
            </Svg>
            <Text style={styles.startText}>{props.action}</Text>
          </View>
        </View>
      </Pressable>
    </Link>
  );
}

function WeekCard({ monday, today, week, planned }: { monday: string; today: string; week: WorkoutEntry[]; planned: number | null }) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const minutes = days.map((d) => week.filter((e) => e.date === d).reduce((s, e) => s + e.minutes, 0));
  const max = Math.max(45, ...minutes);
  const total = minutes.reduce((a, b) => a + b, 0);
  const done = week.filter((e) => e.planDayId !== null).length;
  return (
    <View style={styles.card} accessible accessibilityLabel={`${t.yourWeek}: ${planned ? t.weekSessions(done, planned) : t.weekMinutes(total)}`}>
      <View style={styles.sectionRow}>
        <Text style={styles.cardTitleLeft}>{t.yourWeek}</Text>
        <Text style={styles.small}>{planned ? t.weekSessions(done, planned) : t.weekMinutes(total)}</Text>
      </View>
      <View style={styles.bars}>
        {minutes.map((m, i) => (
          <View key={days[i]} style={styles.barCol}>
            <View
              style={[
                styles.bar,
                { height: `${Math.max(m / max, 0.12) * 100}%` },
                m > 0 ? styles.barOn : days[i] === today ? styles.barToday : styles.barOff,
              ]}
            />
            <Text style={[styles.weekday, days[i] === today && styles.weekdayToday]}>{tr.history.weekdays[i]}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm, ...shadow },
  center: { alignItems: 'center' },
  small: { fontSize: 12, color: colors.textMuted },
  cardTitle: { fontSize: 18, fontWeight: '700', textAlign: 'center' },
  cardText: { fontSize: 14, color: colors.textMuted, textAlign: 'center', lineHeight: 21 },
  full: { alignSelf: 'stretch' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, backgroundColor: colors.ink },
  streakText: { fontSize: 13, fontWeight: '600', color: '#FFFFFF' },
  ringCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, ...shadow },
  ringStats: { flex: 1, gap: 10 },
  statLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statValue: { fontSize: 17, fontWeight: '700' },
  quickRow: { flexDirection: 'row', gap: 8 },
  quick: { flex: 1, minHeight: 78, borderRadius: 20, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 4 },
  quickIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickText: { fontSize: 12, fontWeight: '600' },
  photoCard: { height: 180, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.ink },
  photoContent: { flex: 1, padding: 18, paddingRight: 110, justifyContent: 'space-between' },
  eyebrow: { fontSize: 12, fontWeight: '600', letterSpacing: 0.4, color: '#8CC3A6' },
  photoTitle: { fontSize: 24, fontWeight: '700', color: '#FFFFFF' },
  photoMeta: { fontSize: 13, color: '#D6DAD3' },
  startButton: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: MIN_TOUCH, paddingHorizontal: 16, borderRadius: 14, backgroundColor: '#FFFFFF' },
  startText: { fontSize: 15, fontWeight: '600' },
  bars: { flexDirection: 'row', gap: 6, height: 76, alignItems: 'flex-end' },
  barCol: { flex: 1, height: '100%', justifyContent: 'flex-end', alignItems: 'center', gap: 4 },
  bar: { width: '100%', borderRadius: 8 },
  barOn: { backgroundColor: colors.ringStart },
  barOff: { backgroundColor: colors.ringTrack },
  barToday: { borderWidth: 2, borderStyle: 'dashed', borderColor: '#B9BEC4' },
  weekday: { fontSize: 11, color: colors.textMuted },
  weekdayToday: { fontWeight: '700', color: colors.text },
  aiCard: { backgroundColor: colors.lavender, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  cardTitleLeft: { fontSize: 16, fontWeight: '700' },
  cardTextLeft: { fontSize: 14, color: colors.textMuted, lineHeight: 21 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  section: { fontSize: 18, fontWeight: '600' },
  seeAll: { minHeight: MIN_TOUCH, justifyContent: 'center' },
  seeAllText: { fontSize: 14, fontWeight: '600', color: colors.accent },
  meals: { gap: spacing.sm, paddingRight: spacing.md },
  mealCard: { width: 160, borderRadius: radius.md, padding: 14, gap: spacing.sm },
  mealSlot: { fontSize: 12, color: colors.textMuted },
  mealName: { fontSize: 16, fontWeight: '600', lineHeight: 21 },
});
