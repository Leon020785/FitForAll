import { router, useLocalSearchParams } from 'expo-router';

import { CompareBars } from '@/components/CompareBars';
import { paceOf, previousTrip, trend } from '@/lib/status/compare';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native';

import { formatRecord } from '@/components/RecordsCard';
import { Button } from '@/components/ui/Button';
import { RouteMap } from '@/components/RouteMap';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useTraining } from '@/context/TrainingContext';
import { useRecords } from '@/hooks/useRecords';
import { tr } from '@/i18n';
import { recordsSetBy } from '@/lib/gps/records';
import { loadRoute, type RouteSummary } from '@/lib/gps/store';
import { formatDuration, formatPace, paceSecPerKm, speedKmh, type Track } from '@/lib/gps/track';
import { formatNumber, getNumberLocale } from '@/lib/format';
import { Icon } from '@/components/ui/Icon';

const km = (m: number) =>
  new Intl.NumberFormat(getNumberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(m / 1000);

/** En gemt GPS-tur: kort, nøgletal og tider pr. km. */
export default function ActivityScreen() {
  const t = tr.gps;
  const { id, fresh } = useLocalSearchParams<{ id?: string; fresh?: string }>();
  const { removeWorkout } = useTraining();
  const { records, activities } = useRecords();
  const [data, setData] = useState<{ track: Track; summary: RouteSummary } | null | undefined>(undefined);

  useEffect(() => {
    if (!id) return setData(null);
    loadRoute(id)
      .then(setData)
      .catch(() => setData(null));
  }, [id]);

  if (data === undefined) return <ActivityIndicator style={styles.center} />;
  if (data === null) {
    return (
      <Screen title={t.activityTitle} back backFallback="/training" withTabBar={false}>
        <Text style={styles.text}>{t.noRoute}</Text>
      </Screen>
    );
  }

  const { track, summary: s } = data;
  // Rekorder, turen har lige nu – og dem den satte, da den blev gemt (fejres én gang efter gem).
  const holds = records.filter((r) => r.activityId === id);
  const justSet = fresh === '1' && id ? recordsSetBy(id, activities) : [];
  const ride = s.kind === 'ride';
  const pace = paceSecPerKm(s.distanceM, s.movingSec);
  const fullSplits = s.splits.filter((x) => x.meters === 1000);
  const fastest = fullSplits.length > 1 ? Math.min(...fullSplits.map((x) => x.seconds)) : null;
  // Hurtigste km får den længste søjle.
  const quickest = s.splits.length > 0 ? Math.min(...s.splits.map((x) => (x.seconds * 1000) / x.meters)) : 1;

  const remove = () =>
    Alert.alert(t.deleteTrip, t.deleteTripConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: async () => {
          if (id) await removeWorkout(id);
          router.replace({ pathname: '/training', params: { view: 'today' } });
        },
      },
    ]);

  return (
    <Screen subtitle={`${s.date} · ${s.time}`} title={s.name} back backFallback="/training" withTabBar={false}>
      {justSet.length > 0 && (
        <View style={styles.celebrate} accessibilityLiveRegion="polite">
          <Text style={styles.celebrateTitle}>{tr.records.newRecord}</Text>
          <Text style={styles.text}>{tr.records.newRecordText}</Text>
          {justSet.map((r) => (
            <Text key={r.key} style={styles.celebrateLine}>
              {tr.records.names[r.key]}: {formatRecord(r)}
            </Text>
          ))}
        </View>
      )}

      <RouteMap track={track} accessibilityLabel={s.name} />

      {holds.length > 0 && justSet.length === 0 && (
        <View style={styles.badges}>
          {holds.map((r) => (
            <View key={r.key} style={styles.badge}>
              <Icon name="trophy" size={14} />
              <Text style={styles.badgeText}>
                {tr.records.names[r.key]} · {formatRecord(r)}
              </Text>
            </View>
          ))}
        </View>
      )}

      <View style={styles.grid}>
        <Stat label={t.distance} value={`${km(s.distanceM)} ${t.km}`} />
        <Stat label={t.moving} value={formatDuration(s.movingSec)} />
        {ride ? (
          <Stat
            label={t.speed}
            value={`${new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 }).format(speedKmh(s.distanceM, s.movingSec))} ${t.kmh}`}
          />
        ) : (
          <Stat label={t.pace} value={`${formatPace(pace)} ${t.perKm}`} />
        )}
        <Stat label={t.kcal} value={s.kcal !== null ? `${formatNumber(s.kcal)} kcal` : '–'} />
        <Stat label={t.climb} value={`${formatNumber(s.climbM)} m`} />
      </View>

      {(() => {
        // Sammenlign med sidste tur af samme slags (løb, cykel, gang, vandring).
        const current = id ? activities.find((a) => a.id === id) : undefined;
        const prev = id ? previousTrip(activities, id) : null;
        if (!current || !prev) return null;
        const nowPace = paceOf(current);
        const prevPace = paceOf(prev);
        const fmtSpeed = (a: number) =>
          `${new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 }).format(speedKmh(a > 0 ? 1000 : 0, a))} ${t.kmh}`;
        return (
          <View style={styles.compareWrap}>
            <Text style={styles.cardTitle} accessibilityRole="header">
              {tr.compare.title}
            </Text>
            <CompareBars
              rows={[
                {
                  label: tr.compare.distance,
                  now: current.distanceM,
                  before: prev.distanceM,
                  nowText: `${km(current.distanceM)} ${t.km}`,
                  beforeText: `${km(prev.distanceM)} ${t.km}`,
                  trend: trend(current.distanceM, prev.distanceM),
                },
                ...(nowPace > 0 && prevPace > 0
                  ? [
                      ride
                        ? {
                            label: tr.compare.speed,
                            // Fart: højere er bedre, så søjlen viser km/t.
                            now: 3600 / nowPace,
                            before: 3600 / prevPace,
                            nowText: fmtSpeed(nowPace),
                            beforeText: fmtSpeed(prevPace),
                            trend: trend(nowPace, prevPace, false),
                          }
                        : {
                            label: tr.compare.pace,
                            // Tempo: hurtigere = længere søjle, så "mere" altid ser bedre ud.
                            now: 1 / nowPace,
                            before: 1 / prevPace,
                            nowText: `${formatPace(nowPace)} ${t.perKm}`,
                            beforeText: `${formatPace(prevPace)} ${t.perKm}`,
                            trend: trend(nowPace, prevPace, false),
                          },
                    ]
                  : []),
              ]}
            />
          </View>
        );
      })()}

      {s.splits.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.cardTitle} accessibilityRole="header">
            {t.splits}
          </Text>
          {s.splits.map((sp) => {
            const perKm = (sp.seconds * 1000) / sp.meters;
            const isFastest = fastest !== null && sp.meters === 1000 && sp.seconds === fastest;
            return (
              <View key={sp.km} style={styles.splitRow} accessible accessibilityLabel={`${t.splitKm(sp.km)}: ${formatPace(perKm)}`}>
                <Text style={styles.splitKm}>{sp.meters === 1000 ? t.splitKm(sp.km) : `${km(sp.meters)} ${t.km}`}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.bar, { width: `${Math.max(15, (quickest / perKm) * 100)}%` }, isFastest && styles.barFast]} />
                </View>
                <Text style={styles.splitPace}>
                  {ride ? `${new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 }).format(3600 / perKm)}` : formatPace(perKm)}
                  {isFastest ? ` · ${t.fastest}` : ''}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      <Button
        label={t.repeatButton(t.workoutName[s.kind])}
        onPress={() => router.push({ pathname: '/record', params: { route: id } })}
      />

      <Pressable onPress={remove} accessibilityRole="button" style={styles.delete}>
        <Text style={styles.deleteText}>{t.deleteTrip}</Text>
      </Pressable>
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.small}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  compareWrap: { gap: spacing.sm },
  celebrate: { backgroundColor: colors.peach, borderRadius: radius.md, padding: spacing.md, gap: 4, borderWidth: 2, borderColor: colors.gold },
  celebrateTitle: { fontSize: 22, fontWeight: '700', color: colors.text },
  celebrateLine: { fontSize: 16, fontWeight: '700', color: colors.text },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.peach, borderRadius: radius.pill, paddingHorizontal: 12, paddingVertical: 6 },
  badgeText: { fontSize: 13, fontWeight: '600', color: colors.text },
  center: { flex: 1, backgroundColor: colors.background },
  text: { fontSize: 15, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stat: { flexBasis: '47%', flexGrow: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  statValue: { fontSize: 20, fontWeight: '700', color: colors.text },
  small: { fontSize: 12, color: colors.textMuted },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  cardTitle: { fontSize: 16, fontWeight: '700', color: colors.text },
  splitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 28 },
  splitKm: { width: 64, fontSize: 13, color: colors.textMuted },
  barTrack: { flex: 1, height: 12, borderRadius: 6, backgroundColor: colors.ringTrack, overflow: 'hidden' },
  bar: { height: 12, borderRadius: 6, backgroundColor: colors.ringStart },
  barFast: { backgroundColor: colors.accent },
  splitPace: { width: 64, textAlign: 'right', fontSize: 14, fontWeight: '700', color: colors.text },
  delete: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  deleteText: { fontSize: 14, fontWeight: '600', color: colors.error },
});
