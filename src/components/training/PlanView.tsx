import { Link } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { Pill } from '@/components/ui/Pill';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, pastels, radius, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { estimateMinutes, nextPlanDay, planFromTemplate, TEMPLATES, templateInfo, type PlanDay } from '@/lib/training/plan';

const t = tr.trainingPlan;
const COACH_HREF = { pathname: '/coach', params: { mode: 'trainingplan' } } as const;

/** "Plan": træningsplanen som kort pr. pas – eller valg af plan, hvis der ingen er. */
export function PlanView({ header }: { header: ReactNode }) {
  const { plan, setPlan, loadRecentStrength, revision } = useTraining();
  const [next, setNext] = useState<PlanDay | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    if (plan) loadRecentStrength().then((h) => setNext(nextPlanDay(plan, h)));
  }, [plan, revision, loadRecentStrength]);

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

      {plan.days.map((day, i) => {
        const isNext = next?.id === day.id;
        const expanded = open === day.id || isNext;
        return (
          <View
            key={day.id}
            style={[styles.card, { backgroundColor: pastels[i % pastels.length] }, isNext && styles.nextCard]}
          >
            <Pressable
              onPress={() => setOpen(open === day.id ? null : day.id)}
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={styles.cardHead}
            >
              <View style={styles.flex}>
                {isNext && <Text style={styles.nextLabel}>{t.next}</Text>}
                <Text style={styles.cardTitle}>{day.name}</Text>
                <Text style={styles.muted}>
                  {day.focus ? `${day.focus} · ` : ''}
                  {t.exercises(day.exercises.length)} · {t.about(estimateMinutes(day))}
                </Text>
              </View>
              <Text style={styles.chevron}>{expanded ? '−' : '+'}</Text>
            </Pressable>

            {expanded &&
              day.exercises.map((e) => (
                <View key={e.name} style={styles.exercise}>
                  <Text style={styles.exerciseName}>{e.name}</Text>
                  <Text style={styles.muted}>
                    {e.sets} × {e.reps} · {t.rest(e.restSec)}
                  </Text>
                  {e.note && <Text style={styles.note}>{e.note}</Text>}
                </View>
              ))}

            <Link href={{ pathname: '/workout', params: { day: day.id } }} asChild>
              <Button label={`${t.start} ${day.name}`} variant={isNext ? 'dark' : 'light'} />
            </Link>
          </View>
        );
      })}

      <Link href={COACH_HREF} asChild>
        <Button label={t.editWithCoach} />
      </Link>
      <Button label={t.newPlan} variant="outline" onPress={confirmNew} />
    </Screen>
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
  nextCard: { borderWidth: 2, borderColor: colors.ink },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  cardTitle: { fontSize: 18, fontWeight: '700' },
  nextLabel: { fontSize: 12, fontWeight: '700', color: colors.accentDark, textTransform: 'uppercase' },
  chevron: { fontSize: 22, fontWeight: '600', paddingHorizontal: 8 },
  exercise: { backgroundColor: colors.card, borderRadius: radius.sm, padding: 12, gap: 2 },
  exerciseName: { fontSize: 15, fontWeight: '600' },
  note: { fontSize: 13, color: colors.textMuted, fontStyle: 'italic' },
});
