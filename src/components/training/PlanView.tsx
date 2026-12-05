import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { ExerciseRow } from '@/components/training/ExerciseRow';

import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { trainingPhoto } from '@/constants/photos';
import { colors, pastels, radius, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { formatNumber } from '@/lib/format';
import { addDays } from '@/lib/training/calendar';
import { estimateMinutes, nextPlanDay, planFromTemplate, TEMPLATES, templateInfo, type PlanDay } from '@/lib/training/plan';
import { buildReport, type ExerciseProgress } from '@/lib/training/report';

const t = tr.trainingPlan;
const COACH_HREF = { pathname: '/coach', params: { mode: 'trainingplan' } } as const;
const TIP_KEY = 'tip_exercise_guide_closed';

/** "Plan": træningsplanen som kort pr. pas – eller valg af plan, hvis der ingen er. */
export function PlanView({ header }: { header: ReactNode }) {
  const { plan, setPlan, loadRecentStrength, loadRange, revision } = useTraining();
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
        {header}
        <View style={styles.hero}>
          <Text style={styles.heroTitle}>{t.emptyTitle}</Text>
          <Text style={styles.muted}>{t.emptyText}</Text>
          <Link href={COACH_HREF} asChild>
            <Button label={t.withCoach} variant="dark" />
          </Link>
        </View>

        <Text style={styles.section} accessibilityRole="header">
          {t.templatesTitle}
        </Text>
        {TEMPLATES.map((tpl, i) => (
          <View key={tpl.id} style={[styles.card, { backgroundColor: pastels[i % pastels.length] }]}>
            <Text style={styles.cardTitle}>{templateInfo(tpl.id, tr.templateText).name}</Text>
            <View style={styles.pills}>
              <Pill label={t.levels[tpl.level]} />
              <Pill label={t.perWeek(tpl.daysPerWeek)} />
              <Pill label={t.equipment[tpl.equipment]} />
            </View>
            <Text style={styles.muted}>{templateInfo(tpl.id, tr.templateText).notes}</Text>
            <Button label={t.use} variant="light" onPress={() => setPlan(planFromTemplate(tpl.id, tr.templateText))} />
          </View>
        ))}
      </Screen>
    );
  }

  const confirmNew = () =>
    Alert.alert(t.confirmNewTitle, t.confirmNewText, [
      { text: t.cancel, style: 'cancel' },
      { text: t.confirmNew, style: 'destructive', onPress: () => setPlan(null) },
    ]);

  return (
    <Screen subtitle={tr.training.title} title={plan.name}>
      {header}
      <View style={styles.pills}>
        <Pill label={t.levels[plan.level]} />
        <Pill label={t.goals[plan.goal]} />
        <Pill label={t.perWeek(plan.daysPerWeek)} />
        <Pill label={t.equipment[plan.equipment]} />
      </View>
      {plan.notes !== '' && <Text style={styles.muted}>{plan.notes}</Text>}

      {next && (
        <DayPhotoCard day={next} index={plan.days.findIndex((d) => d.id === next.id)} big label={t.next} />
      )}

      {plan.days.length > 1 && (
        <>
          <Text style={styles.section} accessibilityRole="header">
            {t.otherSessions}
          </Text>
          <View style={styles.grid}>
            {plan.days
              .map((day, i) => ({ day, i }))
              .filter(({ day }) => day.id !== next?.id)
              .map(({ day, i }) => (
                <DayPhotoCard key={day.id} day={day} index={i} />
              ))}
          </View>
        </>
      )}

      {best && (
        <View style={styles.progressCard}>
          <View style={styles.progressIcon}>
            <Text style={styles.progressArrow}>↗</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.exerciseName}>{t.bestProgress(best.name, formatNumber(best.diff))}</Text>
            <Text style={styles.muted}>{t.bestProgressText(formatNumber(best.firstKg), formatNumber(best.lastKg))}</Text>
          </View>
        </View>
      )}

      {showTip && (
        <View style={styles.tip}>
          <Svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="#5B3FA0" strokeWidth={2} strokeLinecap="round">
            <Circle cx={12} cy={12} r={9} />
            <Path d="M12 11v5M12 8h.01" />
          </Svg>
          <Text style={styles.tipText}>{tr.exercise.tip}</Text>
          <Pressable onPress={closeTip} accessibilityRole="button" accessibilityLabel={tr.exercise.closeTip} style={styles.tipClose}>
            <Text style={styles.tipCloseText}>×</Text>
          </Pressable>
        </View>
      )}

      {plan.days.map((day, i) => {
        const expanded = open === day.id;
        return (
          <View key={day.id} style={[styles.card, { backgroundColor: pastels[i % pastels.length] }]}>
            <Pressable
              onPress={() => setOpen(expanded ? null : day.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={styles.cardHead}
            >
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>{day.name}</Text>
                <Text style={styles.muted}>
                  {day.focus ? `${day.focus} · ` : ''}
                  {t.exercises(day.exercises.length)} · {t.about(estimateMinutes(day))}
                </Text>
              </View>
              <Text style={styles.chevron}>{expanded ? '−' : '+'}</Text>
            </Pressable>
            {expanded &&
              day.exercises.map((e, ei) => (
                <ExerciseRow
                  key={`${e.name}-${ei}`}
                  dayId={day.id}
                  index={ei}
                  exercise={e}
                  meta={`${e.sets} × ${e.reps} · ${t.rest(e.restSec)}`}
                />
              ))}
          </View>
        );
      })}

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

      <Link href={COACH_HREF} asChild>
        <Button label={t.editWithCoach} />
      </Link>
      <Button label={t.newPlan} variant="outline" onPress={confirmNew} />
    </Screen>
  );
}

/** Et pas som fotokort. Stort for næste pas, mindre i gitteret. Tryk starter passet. */
function DayPhotoCard({ day, index, big = false, label }: { day: PlanDay; index: number; big?: boolean; label?: string }) {
  const photo = trainingPhoto(index);
  return (
    <Link href={{ pathname: '/workout', params: { day: day.id } }} asChild>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t.start} ${day.name}`}
        style={StyleSheet.flatten([styles.photoCard, big ? styles.photoBig : styles.photoSmall])}
      >
        <Image source={photo.source} contentFit="cover" contentPosition={photo.position} style={StyleSheet.absoluteFill} />
        <LinearGradient
          colors={['rgba(21,25,28,0.05)', 'rgba(21,25,28,0.9)']}
          locations={[0.3, 1]}
          style={StyleSheet.absoluteFill}
        />
        {label && (
          <View style={styles.photoTag}>
            <Text style={styles.photoTagText}>{label.toUpperCase()}</Text>
          </View>
        )}
        <View style={styles.photoBottom}>
          <View style={styles.flex}>
            <Text style={big ? styles.photoTitleBig : styles.photoTitle}>{day.name}</Text>
            <Text style={styles.photoMeta} numberOfLines={1}>
              {big && day.focus ? `${day.focus} · ` : ''}
              {t.about(estimateMinutes(day))}
            </Text>
          </View>
          {big && (
            <View style={styles.play}>
              <Text style={styles.playText}>▶</Text>
            </View>
          )}
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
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
  tipCloseText: { fontSize: 22, color: colors.textMuted },
  machine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#C9CEC6',
    borderRadius: radius.md,
    padding: 14,
    minHeight: 76,
  },
  machineIcon: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  exerciseName: { fontSize: 15, fontWeight: '600' },
  note: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  photoCard: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.ink },
  photoBig: { height: 230 },
  photoSmall: { height: 170, flexGrow: 1, flexBasis: '45%' },
  photoTag: { position: 'absolute', top: 14, left: 14, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: '#8CC3A6' },
  photoTagText: { fontSize: 12, fontWeight: '700', color: colors.ink },
  photoBottom: { position: 'absolute', left: 16, right: 16, bottom: 14, flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  photoTitleBig: { fontSize: 26, fontWeight: '700', color: '#FFFFFF' },
  photoTitle: { fontSize: 18, fontWeight: '700', color: '#FFFFFF' },
  photoMeta: { fontSize: 13, color: '#D6DAD3' },
  play: { width: 56, height: 56, borderRadius: 18, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  playText: { fontSize: 18, color: colors.ink },
  progressCard: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: radius.md, padding: 14 },
  progressIcon: { width: 44, height: 44, borderRadius: 14, backgroundColor: colors.mint, alignItems: 'center', justifyContent: 'center' },
  progressArrow: { fontSize: 22, fontWeight: '700', color: colors.accentDark },
});
