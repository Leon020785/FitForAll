import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link, router, type Href } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { BurnStatus } from '@/components/BurnStatus';
import { RecordCard } from '@/components/RecordCard';
import { RecordsCard } from '@/components/RecordsCard';
import { WeeklyGoalCard } from '@/components/WeeklyGoalCard';
import { TipCard } from '@/components/TipCard';
import { TrainingRingCard } from '@/components/TrainingRingCard';
import { ActivityCalendar } from '@/components/training/ActivityCalendar';
import { ExerciseRow } from '@/components/training/ExerciseRow';
import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, pastels, radius, spacing } from '@/constants/theme';
import { LivePhoto } from '@/components/ui/LivePhoto';
import { dayPhoto, dayPhotos, type Photo } from '@/constants/photos';
import { useProfile } from '@/context/ProfileContext';
import { validateProfile } from '@/lib/profile-validation';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { formatNumber } from '@/lib/format';
import { addDays } from '@/lib/training/calendar';
import { estimateMinutes, nextPlanDay, planFromTemplate, TEMPLATES, templateInfo, templatesForSport, type PlanDay } from '@/lib/training/plan';
import { SPORTS, sportsForPlan, type Sport } from '@/lib/sports';
import { trainingTips } from '@/lib/tips';
import { buildReport, type ExerciseProgress } from '@/lib/training/report';
import { cardioOrder } from '@/lib/stretches';
import { Icon } from '@/components/ui/Icon';

const t = tr.trainingPlan;
const COACH_HREF = { pathname: '/coach', params: { mode: 'trainingplan' } } as const;
const TIP_KEY = 'tip_exercise_guide_closed';

/** "Plan": træningsplanen som kort pr. pas – eller valg af plan, hvis der ingen er. */
export function PlanView() {
  const { plan, setPlan, active, loadRecentStrength, loadRange, revision } = useTraining();
  const { sports, values } = useProfile();
  const profile = validateProfile(values);
  const ageYears = profile.ok ? profile.body.ageYears : null;
  const planSports = sportsForPlan(sports);
  const sportNames = planSports.map((x) => tr.sports.names[x].toLowerCase()).join(` ${tr.common.and} `);
  const [showOther, setShowOther] = useState(false);
  // Sportsplaner: brugerens egne sportsgrene først, derefter resten.
  const sportChoices = [...planSports, ...SPORTS.filter((x) => x !== 'strength' && !planSports.includes(x))];
  const [pickSport, setPickSport] = useState<Sport>(sportChoices[0]);
  const [next, setNext] = useState<PlanDay | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [best, setBest] = useState<ExerciseProgress | null>(null);

  useEffect(() => {
    if (plan)
      loadRecentStrength().then((h) => {
        const n = nextPlanDay(plan, h);
        setNext(n);
        // Næste pas er foldet ud fra start, så man ser øvelserne og "Se guide" med det samme.
        setOpen((current) => current ?? n.id);
      });
  }, [plan, revision, loadRecentStrength]);

  // Tip om at man kan trykke på en øvelse – vises, til brugeren lukker det.
  const [showTip, setShowTip] = useState(false);
  useEffect(() => {
    getValue(TIP_KEY)
      .then((v) => setShowTip(v !== '1'))
      .catch(() => setShowTip(true));
  }, []);
  const closeTip = () => {
    setShowTip(false);
    setValue(TIP_KEY, '1').catch(() => undefined);
  };

  // Bedste fremgang de sidste 30 dage – vises som et lille motiverende kort.
  useEffect(() => {
    const today = todayKey();
    const from = addDays(today, -29);
    loadRange(from, today).then((entries) => {
      const top = buildReport(entries, plan, from, today).progress[0];
      setBest(top && top.diff > 0 ? top : null);
    });
  }, [plan, revision, loadRange]);

  if (!plan) {
    return (
      <Screen subtitle={tr.training.title} title={t.title}>
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>{t.emptyTitle}</Text>
          <Text style={styles.muted}>{t.emptyText}</Text>
          <Link href={COACH_HREF} asChild>
            <Button label={t.withCoach} variant="dark" />
          </Link>
        </View>

        <RecordCard />
        <WeeklyGoalCard />
        <RecordsCard />
        <TipCard ids={trainingTips(null, sports)} />

        {planSports.length > 0 ? (
          <Link href={{ pathname: '/coach', params: { mode: 'trainingplan', q: tr.sports.askPlan(sportNames) } }} asChild>
            <Button label={tr.sports.planFor(sportNames)} icon="chat" variant="dark" />
          </Link>
        ) : sports.length === 0 ? (
          <View style={styles.sportCard}>
            <Text style={styles.muted}>{tr.sports.pick}</Text>
            <Link href="/profile" asChild>
              <Button label={tr.sports.pickButton} variant="outline" />
            </Link>
          </View>
        ) : null}

        <Text style={styles.section} accessibilityRole="header">
          {planSports.length > 0 ? t.sportPlansTitle : t.otherSportsTitle}
        </Text>
        <Text style={styles.muted}>{t.sportPlanHint}</Text>
        <View style={styles.sportChips} accessibilityRole="tablist">
          {sportChoices.map((sport) => {
            const on = sport === pickSport;
            return (
              <Pressable
                key={sport}
                onPress={() => setPickSport(sport)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={[styles.sportChip, on && styles.sportChipOn]}
              >
                <Text style={[styles.sportChipText, on && styles.sportChipTextOn]}>{tr.sports.names[sport]}</Text>
              </Pressable>
            );
          })}
        </View>
        {templatesForSport(pickSport).map((tpl) => (
          <TemplateCard key={tpl.id} tpl={tpl} color={colors.lavender} onUse={() => setPlan(planFromTemplate(tpl.id, tr.templateText))} />
        ))}

        <Text style={styles.section} accessibilityRole="header">
          {t.strengthPlansTitle}
        </Text>
        {TEMPLATES.filter((tpl) => !tpl.sport).map((tpl, i) => (
          <TemplateCard
            key={tpl.id}
            tpl={tpl}
            color={pastels[i % pastels.length]}
            onUse={() => setPlan(planFromTemplate(tpl.id, tr.templateText))}
          />
        ))}
      </Screen>
    );
  }

  const confirmNew = () =>
    Alert.alert(t.confirmNewTitle, t.confirmNewText, [
      { text: t.cancel, style: 'cancel' },
      { text: t.confirmNew, style: 'destructive', onPress: () => setPlan(null) },
    ]);

  const nextIndex = next ? plan.days.findIndex((d) => d.id === next.id) : -1;

  return (
    <Screen subtitle={plan.name} title={tr.training.title}>
      {active ? (
        <NextCard
          eyebrow={tr.trainingPlan.activeBanner(active.dayName).toUpperCase()}
          title={active.dayName}
          meta=""
          action={t.continue}
          href="/workout"
          photos={dayPhotos(plan.days.find((d) => d.id === active.planDayId) ?? { id: '', name: active.dayName }, plan.sport, ageYears, values.sex, 0)}
        />
      ) : next ? (
        <NextCard
          eyebrow={t.next.toUpperCase()}
          title={next.name}
          meta={`${t.exercises(next.exercises.length)} · ${t.about(estimateMinutes(next))}`}
          action={t.start}
          href={{ pathname: '/workout', params: { day: next.id } }}
          photos={dayPhotos(next, plan.sport, ageYears, values.sex, nextIndex)}
        />
      ) : null}

      <TrainingRingCard />
      <RecordCard />
      <WeeklyGoalCard />
      <ActivityCalendar next={next} />
      <BurnStatus />
      <RecordsCard />
      <TipCard ids={trainingTips(plan.goal, sports)} />

      {showTip && (
        <View style={styles.tip}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke={colors.fgViolet} strokeWidth={2} strokeLinecap="round">
            <Circle cx={12} cy={12} r={9} />
            <Path d="M12 11v5M12 8h.01" />
          </Svg>
          <Text style={styles.tipText}>{tr.exercise.tip}</Text>
          <Pressable onPress={closeTip} accessibilityRole="button" accessibilityLabel={tr.exercise.closeTip} style={styles.tipClose}>
            <Icon name="close" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      )}

      {next &&
        next.exercises.map((e, ei) => (
          <ExerciseRow
            key={`${e.name}-${ei}`}
            dayId={next.id}
            index={ei}
            exercise={e}
            meta={`${e.sets} × ${e.reps} · ${t.rest(e.restSec)}`}
          />
        ))}

      <Link href="/machine" asChild>
        <Pressable accessibilityRole="button" style={styles.machine}>
          <View style={styles.machineIcon}>
            <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M4 8h3l2-3h6l2 3h3v11H4z" />
              <Circle cx={12} cy={13} r={3.5} />
            </Svg>
          </View>
          <View style={styles.flex}>
            <Text style={styles.exerciseName}>{tr.machine.addFromMachine}</Text>
            <Text style={styles.muted}>{tr.machine.addFromMachineText}</Text>
          </View>
        </Pressable>
      </Link>

      <Link href="/stretch" asChild>
        <Pressable accessibilityRole="button" style={styles.stretchCard}>
          <View style={styles.flex}>
            <View style={styles.iconTitle}>
              <Icon name="stretch" size={18} />
              <Text style={styles.exerciseName}>{tr.stretch.cardTitle}</Text>
            </View>
            <Text style={styles.muted}>{tr.stretch.cardText}</Text>
          </View>
          <Text style={styles.stretchChevron}>›</Text>
        </Pressable>
      </Link>

      <View style={styles.cardioCard}>
        <View style={styles.iconTitle}>
          <Icon name="run" size={18} />
          <Text style={styles.exerciseName}>{tr.cardio.title}</Text>
        </View>
        <Text style={styles.cardioText}>{tr.cardio[cardioOrder(plan.goal, sports)]}</Text>
        <Text style={styles.muted}>{tr.cardio.warmup}</Text>
      </View>

      <View style={styles.navRow}>
        <NavButton
          label={showOther ? tr.trainingViews.hideOther : t.otherSessions}
          onPress={() => setShowOther((v) => !v)}
          expanded={showOther}
        />
        <NavButton label={tr.trainingViews.history} onPress={() => router.setParams({ view: 'history' })} />
        <NavButton label={tr.trainingViews.logOther} onPress={() => router.setParams({ view: 'today' })} />
      </View>

      {showOther && (
        <>
          <View style={styles.pills}>
            <Pill label={t.levels[plan.level]} />
            <Pill label={t.goals[plan.goal]} />
            <Pill label={t.perWeek(plan.daysPerWeek)} />
            <Pill label={t.equipment[plan.equipment]} />
          </View>
          {plan.notes !== '' && <Text style={styles.muted}>{plan.notes}</Text>}

          {plan.days.map((day, i) => {
            if (i === nextIndex) return null;
            const expanded = open === day.id;
            return (
              <View key={day.id} style={[styles.card, { backgroundColor: pastels[i % pastels.length] }]}>
                <View style={styles.cardHead}>
                  <Pressable
                    onPress={() => setOpen(expanded ? null : day.id)}
                    accessibilityRole="button"
                    accessibilityState={{ expanded }}
                    style={styles.cardHeadMain}
                  >
                    {(() => {
                      const p = dayPhoto(day, plan.sport, ageYears, values.sex, i);
                      return (
                        <Image source={p.source} contentFit="cover" contentPosition={p.position} style={styles.dayThumb} />
                      );
                    })()}
                    <View style={styles.flex}>
                      <Text style={styles.cardTitle}>{day.name}</Text>
                      <Text style={styles.muted}>
                        {day.focus ? `${day.focus} · ` : ''}
                        {t.exercises(day.exercises.length)} · {t.about(estimateMinutes(day))}
                      </Text>
                    </View>
                    <Text style={styles.chevron}>{expanded ? '−' : '+'}</Text>
                  </Pressable>
                </View>
                {expanded && (
                  <>
                    {day.exercises.map((e, ei) => (
                      <ExerciseRow
                        key={`${e.name}-${ei}`}
                        dayId={day.id}
                        index={ei}
                        exercise={e}
                        meta={`${e.sets} × ${e.reps} · ${t.rest(e.restSec)}`}
                      />
                    ))}
                    <Link href={{ pathname: '/workout', params: { day: day.id } }} asChild>
                      <Button label={`${t.start} ${day.name}`} icon="play" variant="dark" />
                    </Link>
                  </>
                )}
              </View>
            );
          })}

          {best && (
            <View style={styles.progressCard}>
              <View style={styles.progressIcon}>
                <Icon name="trend" size={22} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.exerciseName}>{t.bestProgress(best.name, formatNumber(best.diff))}</Text>
                <Text style={styles.muted}>{t.bestProgressText(formatNumber(best.firstKg), formatNumber(best.lastKg))}</Text>
              </View>
            </View>
          )}

        </>
      )}

      {/* Ret eller skift plan: altid synligt, ikke gemt under "Andre pas". */}
      <Link href={COACH_HREF} asChild>
        <Button label={t.editWithCoach} variant="outline" />
      </Link>
      {planSports.length > 0 && (
        <Link href={{ pathname: '/coach', params: { mode: 'trainingplan', q: tr.sports.askPlan(sportNames) } }} asChild>
          <Button label={tr.sports.planFor(sportNames)} icon="chat" variant="outline" />
        </Link>
      )}
      <Button label={t.newPlan} variant="light" onPress={confirmNew} />
    </Screen>
  );
}

/** Næste pas øverst: mørkt kort med en tydelig Start-knap. */
function NextCard({
  eyebrow,
  title,
  meta,
  action,
  href,
  photos,
}: {
  eyebrow: string;
  title: string;
  meta: string;
  action: string;
  href: Href;
  photos: Photo[];
}) {
  return (
    <View style={styles.nextCard}>
      {/* Foto af passet (fx bænkpres til Push, tennis til tennis), så man ser, hvad man skal. */}
      <LivePhoto photos={photos} />
      <LinearGradient
        colors={['rgba(21,25,28,0.9)', 'rgba(21,25,28,0.55)', 'rgba(21,25,28,0.15)']}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.flex}>
        <Text style={styles.nextEyebrow}>{eyebrow}</Text>
        <Text style={styles.nextTitle}>{title}</Text>
        {meta !== '' && <Text style={styles.nextMeta}>{meta}</Text>}
      </View>
      <Link href={href} asChild>
        <Pressable accessibilityRole="button" accessibilityLabel={`${action} ${title}`} style={styles.nextButton}>
          <Text style={styles.nextButtonText}>{'▶\uFE0E '}{action}</Text>
        </Pressable>
      </Link>
    </View>
  );
}

function NavButton({ label, onPress, expanded }: { label: string; onPress: () => void; expanded?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={expanded === undefined ? undefined : { expanded }}
      style={[styles.navButton, expanded && styles.navButtonOn]}
    >
      <Text style={[styles.navText, expanded && styles.navTextOn]}>{label}</Text>
    </Pressable>
  );
}

/** Kort med en færdig plan: navn, niveau, dage, udstyr, pas og "Brug planen". */
function TemplateCard({ tpl, color, onUse }: { tpl: (typeof TEMPLATES)[number]; color: string; onUse: () => void }) {
  const info = templateInfo(tpl.id, tr.templateText);
  const days = tr.templateText.templates[tpl.id].days as Record<string, { name: string; focus: string }>;
  return (
    <View style={[styles.card, { backgroundColor: color }]}>
      <Text style={styles.cardTitle}>{info.name}</Text>
      <View style={styles.pills}>
        <Pill label={t.levels[tpl.level]} />
        <Pill label={t.perWeek(tpl.daysPerWeek)} />
        <Pill label={t.equipment[tpl.equipment]} />
      </View>
      <Text style={styles.muted}>{info.notes}</Text>
      {tpl.sport &&
        tpl.days.map((d) => (
          <Text key={d.id} style={styles.dayLine}>
            • {days[d.id]?.name ?? d.id}: {days[d.id]?.focus ?? ''}
          </Text>
        ))}
      <Button label={t.use} variant="light" onPress={onUse} />
    </View>
  );
}

const styles = StyleSheet.create({
  stretchCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.mint, borderRadius: radius.md, padding: spacing.md, minHeight: MIN_TOUCH + 20 },
  stretchChevron: { fontSize: 24, fontWeight: '600', color: colors.accentDark },
  cardioCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 6 },
  cardioText: { fontSize: 14, lineHeight: 21, color: colors.text },
  sportChips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  sportChip: { minHeight: 44, paddingHorizontal: 14, borderRadius: radius.pill, backgroundColor: colors.card, borderWidth: 1.5, borderColor: colors.border, justifyContent: 'center' },
  sportChipOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  sportChipText: { fontSize: 14, fontWeight: '600', color: colors.text },
  sportChipTextOn: { color: '#FFFFFF' },
  dayLine: { fontSize: 14, lineHeight: 20, color: colors.text },
  sportCard: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  nextCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    padding: spacing.md,
    minHeight: 170,
    overflow: 'hidden',
  },
  dayThumb: { width: 56, height: 56, borderRadius: 14 },
  nextEyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.6, color: '#8CC3A6' },
  nextTitle: { fontSize: 22, fontWeight: '700', color: '#FFFFFF' },
  nextMeta: { fontSize: 13, color: colors.onInkMuted },
  nextButton: { minHeight: 52, paddingHorizontal: 18, borderRadius: 16, backgroundColor: '#FFFFFF', justifyContent: 'center' },
  nextButtonText: { fontSize: 15, fontWeight: '600', color: colors.accent },
  navRow: { flexDirection: 'row', gap: 8 },
  navButton: { flex: 1, minHeight: 52, borderRadius: 16, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  navButtonOn: { backgroundColor: colors.accent },
  navText: { fontSize: 13, fontWeight: '600', textAlign: 'center' },
  navTextOn: { color: '#FFFFFF' },
  cardHeadMain: { flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 48, gap: 12 },
  flex: { flex: 1 },
  hero: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, gap: spacing.sm },
  heroTitle: { fontSize: 20, fontWeight: '700' },
  section: { fontSize: 17, fontWeight: '700', marginTop: spacing.sm },
  muted: { fontSize: 14, lineHeight: 20, color: colors.textMuted },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  card: { borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { fontSize: 18, fontWeight: '700' },
  chevron: { fontSize: 22, fontWeight: '600', paddingHorizontal: 8 },
  tip: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.lavender, borderRadius: radius.md, paddingLeft: 14, paddingVertical: 6 },
  tipText: { flex: 1, fontSize: 13, lineHeight: 19 },
  tipClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  machine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.borderStrong,
    borderRadius: radius.md,
    padding: 14,
    minHeight: 76,
  },
  machineIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  exerciseName: { fontSize: 15, fontWeight: '600' },
  progressCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.md, padding: 14 },
  progressIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  iconTitle: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
});
