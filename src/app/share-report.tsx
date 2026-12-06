import * as Print from 'expo-print';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/Button';
import { CheckRow } from '@/components/ui/CheckRow';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { useRecords } from '@/hooks/useRecords';
import { useShareSettings } from '@/hooks/useShareSettings';
import { tr } from '@/i18n';
import { getValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { lastWeeks, parseGoal, totalsByWeek } from '@/lib/goals';
import { validateProfile } from '@/lib/profile-validation';
import { formatNumber } from '@/lib/format';
import { encodeShareCode } from '@/lib/share/code';
import { buildReportHtml } from '@/lib/share/report-html';
import { recordSent } from '@/lib/share/history';
import { savePhoto } from '@/lib/progress-photos';
import { shareProgressPhoto } from '@/lib/share/photo-share';
import { buildReport, REPORT_PARTS, REPORT_PERIODS, type ReportPart } from '@/lib/share/report';
import { addDays } from '@/lib/training/calendar';

/** Klienten vælger, hvad træneren må se, og deler en rapport-kode. */
export default function ShareReportScreen() {
  const t = tr.share;
  const { values, sports } = useProfile();
  const { loadRange, plan } = useTraining();
  const { activities, records } = useRecords();
  const [settings] = useShareSettings();
  // "Send igen" fra historikken kan give de samme valg med som parametre.
  const again = useLocalSearchParams<{ days?: string; parts?: string }>();
  // Krop og mad er mere private, så de er slået fra, til brugeren selv vælger dem.
  const [parts, setParts] = useState<ReportPart[]>(() => {
    const fromHistory = (again.parts ?? '').split(',').filter((p): p is ReportPart => REPORT_PARTS.includes(p as ReportPart));
    return fromHistory.length > 0 ? fromHistory : ['training', 'trips', 'activity', 'goal'];
  });
  const [days, setDays] = useState<number>(() => {
    const d = Number(again.days);
    return REPORT_PERIODS.includes(d as (typeof REPORT_PERIODS)[number]) ? d : 7;
  });
  const [error, setError] = useState(false);
  // Fremskridtsbilleder: kræver flueben ved "på eget ansvar".
  const [photoConsent, setPhotoConsent] = useState(false);
  const [keepPhoto, setKeepPhoto] = useState(true);
  const [photoMsg, setPhotoMsg] = useState<string | null>(null);
  const sendPhoto = async (source: 'camera' | 'library') => {
    const p = tr.photos;
    if (!photoConsent) return setPhotoMsg(p.needConsent);
    setPhotoMsg(null);
    let photoId: string | undefined;
    const result = await shareProgressPhoto(source, p.dialogTitle, async (base64) => {
      if (keepPhoto) photoId = (await savePhoto('mine', base64, todayKey())).id;
    }).catch(() => 'unavailable' as const);
    if (result === 'shared') {
      setPhotoMsg(p.sent);
      await recordSent({ kind: 'photo', ...(photoId ? { photoId } : {}) });
    }
    else if (result === 'denied') setPhotoMsg(p.denied);
    else if (result === 'unavailable') setPhotoMsg(p.unavailable);
  };

  const toggle = (p: ReportPart) => setParts((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));

  /** Bygger rapporten ud fra de valgte dele – bruges både til kode og PDF. */
  const buildCurrent = async () => {
    if (!settings) return null;
    const today = todayKey();
    const from = addDays(today, -(days - 1));
    const workouts = await loadRange(from, today);
    const trips = activities
      .filter((a) => a.date >= from)
      .map((a) => ({
        date: a.date,
        kind: a.kind,
        distanceM: a.distanceM,
        movingSec: a.splits.reduce((s, x) => s + x.seconds, 0),
        climbM: a.climbM,
      }));
    const foodDays: { date: string; kcal: number; proteinG: number }[] = [];
    if (parts.includes('food')) {
      for (let i = days - 1; i >= 0; i--) {
        const d = addDays(today, -i);
        const raw = await getValue(`food_day:${d}`).catch(() => null);
        if (!raw) continue;
        try {
          const o = JSON.parse(raw) as { kcal: number; proteinG: number };
          if (o.kcal > 0) foodDays.push({ date: d, kcal: o.kcal, proteinG: o.proteinG });
        } catch {
          // Springes over.
        }
      }
    }
    const goal = parseGoal(await getValue('weekly_goal').catch(() => null));
    const week = lastWeeks(today, 1);
    const goalDone = goal ? totalsByWeek(goal, { trips: activities, workouts }, week)[0] : 0;
    const profile = validateProfile(values);

    const report = buildReport({
      clientId: settings.shareId,
      name: settings.myName,
      today,
      days,
      parts,
      sports,
      planName: plan?.name ?? null,
      workouts,
      trips,
      records: records.map((r) => ({ key: r.key, value: r.value, unit: r.unit, date: r.date })),
      body: profile.ok
        ? { weightKg: profile.body.weightKg, ageYears: profile.body.ageYears, heightCm: profile.body.heightCm, sex: profile.body.sex }
        : null,
      foodDays,
      goal: goal ? { kind: goal.kind, target: goal.target, done: goalDone } : null,
    });
    return report;
  };

  const make = async () => {
    if (parts.length === 0) return setError(true);
    setError(false);
    const report = await buildCurrent();
    if (!report) return;
    const res = await Share.share({ message: t.reportMessage(settings?.myName || '–', days) + encodeShareCode('report', report) });
    if (res.action !== Share.dismissedAction) await recordSent({ kind: 'report', days, parts });
  };

  const [pdfError, setPdfError] = useState(false);
  const makePdf = async () => {
    if (parts.length === 0) return setError(true);
    setError(false);
    setPdfError(false);
    try {
      const report = await buildCurrent();
      if (!report) return;
      const p = tr.pdf;
      const html = buildReportHtml(
        report,
        {
          ...p,
          sections: t.sections,
          typeNames: t.typeNames,
          tripKinds: tr.gps.kinds,
          recordNames: tr.records.names,
          goalKinds: tr.goal.kinds,
          weight: t.weight,
          age: t.age,
          height: t.height,
        },
        (n) => formatNumber(n),
      );
      const { uri } = await Print.printToFileAsync({ html });
      await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf', dialogTitle: p.dialogTitle });
      await recordSent({ kind: 'pdf', days, parts });
    } catch {
      setPdfError(true);
    }
  };

  return (
    <Screen title={t.reportTitle} back backFallback={{ pathname: '/coach', params: { view: 'trainer' } }} withTabBar={false}>
      <Text style={styles.label}>{t.choose}</Text>
      {REPORT_PARTS.map((p) => (
        <CheckRow key={p} label={t.parts[p]} on={parts.includes(p)} onPress={() => toggle(p)} />
      ))}

      <Text style={styles.label}>{t.period}</Text>
      <View style={styles.periods}>
        {REPORT_PERIODS.map((d) => (
          <Pressable
            key={d}
            onPress={() => setDays(d)}
            accessibilityRole="button"
            accessibilityState={{ selected: d === days }}
            style={[styles.period, d === days && styles.periodOn]}
          >
            <Text style={[styles.periodText, d === days && styles.periodTextOn]}>{t.periodDays(d)}</Text>
          </Pressable>
        ))}
      </View>

      {settings && !settings.myName && (
        <Pressable onPress={() => router.push('/coaching')} accessibilityRole="link" style={styles.link}>
          <View style={styles.flex}>
            <Text style={styles.linkText}>{t.myName}</Text>
            <Text style={styles.small}>{t.myNameHint}</Text>
          </View>
          <Text style={styles.chevron}>›</Text>
        </Pressable>
      )}
      {error && <Text style={styles.error}>{t.nothingChosen}</Text>}
      <Button label={t.makeReport} onPress={make} disabled={parts.length === 0} />
      <Button label={tr.pdf.button} variant="outline" onPress={makePdf} disabled={parts.length === 0} />
      <Text style={styles.small}>{tr.pdf.hint}</Text>
      {pdfError && <Text style={styles.error}>{tr.pdf.failed}</Text>}
      <Text style={styles.small}>{t.reportPrivacy}</Text>

      {/* Fremskridtsbilleder – deles direkte af klienten selv, på eget ansvar */}
      <View style={styles.photoCard}>
        <Text style={styles.photoTitle} accessibilityRole="header">
          {tr.photos.title}
        </Text>
        <Text style={styles.photoText}>{tr.photos.text}</Text>
        <CheckRow label={tr.photos.consent} hint={tr.photos.consentHint} on={photoConsent} onPress={() => setPhotoConsent((v) => !v)} />
        <Text style={styles.small}>{tr.photos.rules}</Text>
        <CheckRow label={tr.gallery.keep} hint={tr.gallery.keepHint} on={keepPhoto} onPress={() => setKeepPhoto((v) => !v)} />
        <Button label={tr.photos.take} onPress={() => sendPhoto('camera')} disabled={!photoConsent} />
        <Button label={tr.photos.choose} variant="outline" onPress={() => sendPhoto('library')} disabled={!photoConsent} />
        {photoMsg && (
          <Text style={styles.photoMsg} accessibilityLiveRegion="polite">
            {photoMsg}
          </Text>
        )}
        <Text style={styles.small}>{tr.photos.tip}</Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 15, fontWeight: '700', color: colors.text, marginTop: spacing.xs },
  periods: { flexDirection: 'row', gap: spacing.sm },
  period: { flex: 1, minHeight: MIN_TOUCH, borderRadius: radius.pill, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: colors.border },
  periodOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  periodText: { fontSize: 14, fontWeight: '600', color: colors.text },
  periodTextOn: { color: '#FFFFFF' },
  error: { fontSize: 14, fontWeight: '600', color: colors.error },
  link: { minHeight: MIN_TOUCH, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  chevron: { fontSize: 22, fontWeight: '700', color: colors.accentDark },
  linkText: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  photoCard: { backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm, marginTop: spacing.md },
  photoTitle: { fontSize: 17, fontWeight: '700', color: colors.text },
  photoText: { fontSize: 15, lineHeight: 22, color: colors.text },
  photoMsg: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  small: { fontSize: 13, lineHeight: 19, color: colors.textMuted },
  flex: { flex: 1 },
});
