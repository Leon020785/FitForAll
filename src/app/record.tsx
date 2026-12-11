import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Location from 'expo-location';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Linking, Pressable, StyleSheet, View } from 'react-native';

import { RouteMap } from '@/components/RouteMap';
import { Button } from '@/components/ui/Button';
import { LivePhoto } from '@/components/ui/LivePhoto';
import { gpsPhotos } from '@/constants/photos';
import { ToggleSwitch } from '@/components/ui/ToggleSwitch';
import { Screen } from '@/components/ui/Screen';
import { Text } from '@/components/ui/Text';
import { colors, MIN_TOUCH, radius, spacing } from '@/constants/theme';
import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { tr } from '@/i18n';
import { loadActiveRecording, loadRoute, loadSavedRoutes, saveActiveRecording, storeRoute, type SavedRoute } from '@/lib/gps/store';
import {
  acceptPoint,
  ACTIVITY_KINDS,
  formatDuration,
  formatPace,
  MAX_ACCURACY_M,
  metFor,
  paceSecPerKm,
  speedKmh,
  summarize,
  type ActivityKind,
  type Track,
  type TrackPoint,
} from '@/lib/gps/track';
import { getNumberLocale } from '@/lib/format';
import { getValue, setValue } from '@/lib/db';
import { validateProfile } from '@/lib/profile-validation';
import { useMarkFeature } from '@/hooks/useDiscover';
import { setGpsListener, startBackgroundGps, stopBackgroundGps } from '@/lib/gps/background';
import { endTourActivity, startTourActivity, updateTourActivity } from '@/lib/gps/live-activity';

type Phase = 'idle' | 'recording' | 'paused' | 'saving';
const KEEP_AWAKE_TAG = 'gps-recording';
/** Brugerens eget valg: skærmen tændt under turen (fx telefon på cyklen). */
const SCREEN_ON_TAG = 'gps-screen-on';
const SCREEN_ON_KEY = 'gps_screen_on';

const km = (m: number) =>
  new Intl.NumberFormat(getNumberLocale(), { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(m / 1000);

/** Optag en tur med GPS: løb, cykling eller gåtur. Data bliver på telefonen. */
export default function RecordScreen() {
  useMarkFeature('gps');
  const t = tr.gps;
  const { addWorkouts } = useTraining();
  const { values, sports } = useProfile();
  const profile = validateProfile(values);

  const defaultKind: ActivityKind = sports.includes('cycling') ? 'ride' : sports.includes('walking') ? 'walk' : 'run';
  const [kind, setKind] = useState<ActivityKind>(defaultKind);
  const [phase, setPhase] = useState<Phase>('idle');
  const [track, setTrack] = useState<Track>([]);
  const [denied, setDenied] = useState(false);
  const [lastAcc, setLastAcc] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [restored, setRestored] = useState(false);
  const [now, setNow] = useState(Date.now());
  // "Gå turen igen": en tidligere tur vises som stiplet linje på kortet.
  const { route } = useLocalSearchParams<{ route?: string }>();
  const [ghost, setGhost] = useState<{ track: Track; name: string; distanceM: number } | null>(null);
  const [saved, setSaved] = useState<SavedRoute[]>([]);
  useEffect(() => {
    loadSavedRoutes(5).then(setSaved).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!route) return setGhost(null);
    loadRoute(route)
      .then((r) => {
        if (!r) return setGhost(null);
        setGhost({ track: r.track, name: r.summary.name, distanceM: r.summary.distanceM });
        if (phase === 'idle') setKind(r.summary.kind);
      })
      .catch(() => setGhost(null));
    // phase med vilje udeladt: ruten vælges kun, før turen starter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [route]);

  const trackRef = useRef<Track>([]);
  const accumulatedRef = useRef(0);
  const segStartRef = useRef<number | null>(null);
  const subRef = useRef<Location.LocationSubscription | null>(null);
  const sinceSaveRef = useRef(0);
  // true = GPS kører i baggrunden (iPhone med "Altid"-adgang): telefonen må gerne låses.
  const [background, setBackground] = useState(false);
  const [screenOn, setScreenOn] = useState(false);

  // Husk valget til næste tur.
  useEffect(() => {
    getValue(SCREEN_ON_KEY)
      .then((v) => setScreenOn(v === '1'))
      .catch(() => undefined);
  }, []);
  const changeScreenOn = (v: boolean) => {
    setScreenOn(v);
    setValue(SCREEN_ON_KEY, v ? '1' : '0').catch(() => undefined);
  };

  // Skærmen holdes tændt under en tur, hvis brugeren har valgt det. Slås fra, når turen stopper eller skærmen lukkes.
  useEffect(() => {
    const during = phase === 'recording' || phase === 'paused';
    if (screenOn && during) activateKeepAwakeAsync(SCREEN_ON_TAG).catch(() => undefined);
    else deactivateKeepAwake(SCREEN_ON_TAG).catch(() => undefined);
    return () => {
      deactivateKeepAwake(SCREEN_ON_TAG).catch(() => undefined);
    };
  }, [screenOn, phase]);
  const backgroundRef = useRef(false);
  const lastLiveRef = useRef(0);

  // En tur, der ikke blev gemt (fx hvis appen blev lukket), kan fortsættes.
  useEffect(() => {
    loadActiveRecording()
      .then((a) => {
        if (!a) return;
        trackRef.current = a.track;
        accumulatedRef.current = a.accumulatedMs;
        setTrack(a.track);
        setKind(a.kind);
        setPhase('paused');
        setRestored(true);
      })
      .catch(() => undefined);
  }, []);

  // Uret tikker hvert sekund, mens der optages.
  useEffect(() => {
    if (phase !== 'recording') return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [phase]);

  const persist = useCallback(
    () => saveActiveRecording({ kind, track: trackRef.current, accumulatedMs: accumulatedRef.current }).catch(() => undefined),
    [kind],
  );

  const stopWatching = () => {
    subRef.current?.remove();
    subRef.current = null;
    if (backgroundRef.current) {
      backgroundRef.current = false;
      setGpsListener(null);
      stopBackgroundGps();
    }
    deactivateKeepAwake(KEEP_AWAKE_TAG).catch(() => undefined);
  };

  /** Det, låseskærmen viser. */
  const liveProps = (paused: boolean) => {
    const sum = summarize(trackRef.current, kind);
    const running = !paused && segStartRef.current ? Date.now() - segStartRef.current : 0;
    const elapsed = accumulatedRef.current + running;
    const isRide = kind === 'ride';
    return {
      title: t.liveTitle(t.workoutName[kind]),
      startMs: Date.now() - elapsed,
      paused,
      elapsedText: formatDuration(elapsed / 1000),
      distance: km(sum.distanceM),
      distanceLabel: t.km,
      second: isRide
        ? new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 }).format(speedKmh(sum.distanceM, sum.movingSec))
        : formatPace(paceSecPerKm(sum.distanceM, sum.movingSec)),
      secondLabel: isRide ? t.kmh : t.paceUnit,
      pausedLabel: t.paused,
    };
  };
  useEffect(() => stopWatching, []);

  const onPosition = (loc: Location.LocationObject) => {
    const p: TrackPoint = {
      lat: loc.coords.latitude,
      lon: loc.coords.longitude,
      t: loc.timestamp,
      alt: loc.coords.altitude,
      acc: loc.coords.accuracy,
    };
    setLastAcc(loc.coords.accuracy ?? null);
    const segs = trackRef.current;
    const seg = segs[segs.length - 1];
    if (!seg || !acceptPoint(seg[seg.length - 1], p, kind)) return;
    seg.push(p);
    setTrack(segs.map((s) => s));
    sinceSaveRef.current += 1;
    if (sinceSaveRef.current >= 5) {
      sinceSaveRef.current = 0;
      persist();
    }
    // Låseskærmen opdateres højst hvert 10. sekund (uret tæller selv).
    if (Date.now() - lastLiveRef.current > 10000) {
      lastLiveRef.current = Date.now();
      updateTourActivity(liveProps(false));
    }
  };
  const onPositionRef = useRef(onPosition);
  onPositionRef.current = onPosition;

  const begin = async () => {
    setMessage(null);
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      setDenied(true);
      return;
    }
    setDenied(false);
    trackRef.current = [...trackRef.current, []];
    segStartRef.current = Date.now();
    setNow(Date.now());
    setPhase('recording');
    setRestored(false);
    // iPhone: prøv GPS i baggrunden, så telefonen kan låses. Ellers som før: appen skal være åben.
    setGpsListener((locs) => locs.forEach((l) => onPositionRef.current(l)));
    if (await startBackgroundGps()) {
      backgroundRef.current = true;
      setBackground(true);
    } else {
      setGpsListener(null);
      setBackground(false);
      activateKeepAwakeAsync(KEEP_AWAKE_TAG).catch(() => undefined);
      subRef.current = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 2000, distanceInterval: 3 },
        (l) => onPositionRef.current(l),
      );
    }
    lastLiveRef.current = Date.now();
    startTourActivity(liveProps(false));
  };

  const pause = () => {
    stopWatching();
    if (segStartRef.current) accumulatedRef.current += Date.now() - segStartRef.current;
    segStartRef.current = null;
    setPhase('paused');
    persist();
    updateTourActivity(liveProps(true));
  };

  const finish = async () => {
    if (phase === 'recording') pause();
    const summary = summarize(trackRef.current, kind);
    if (summary.distanceM < 100) {
      setMessage(t.tooShort);
      return;
    }
    setPhase('saving');
    const moving = Math.max(summary.movingSec, 60);
    const kmh = speedKmh(summary.distanceM, moving);
    const met = metFor(kind, kmh);
    const name = `${t.workoutName[kind]} ${km(summary.distanceM)} ${t.km}`;
    try {
      const [entry] = await addWorkouts(
        [{ name, type: 'cardio', minutes: Math.round(moving / 60), met, exercises: [] }],
        profile.ok ? profile.body.weightKg : null,
        'gps',
      );
      await storeRoute(entry.id, trackRef.current, {
        ...summary,
        kind,
        name,
        date: entry.date,
        time: entry.time,
        kcal: entry.kcal,
        met,
      });
      await saveActiveRecording(null);
      endTourActivity();
      router.replace({ pathname: '/activity', params: { id: entry.id, fresh: '1' } });
    } catch {
      setPhase('paused');
    }
  };

  const discard = () =>
    Alert.alert(t.discard, t.discardConfirm, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: async () => {
          stopWatching();
          endTourActivity();
          trackRef.current = [];
          accumulatedRef.current = 0;
          segStartRef.current = null;
          setTrack([]);
          setPhase('idle');
          await saveActiveRecording(null).catch(() => undefined);
        },
      },
    ]);

  const summary = summarize(track, kind);
  const elapsedMs = accumulatedRef.current + (phase === 'recording' && segStartRef.current ? now - segStartRef.current : 0);
  const pace = paceSecPerKm(summary.distanceM, summary.movingSec);
  const pointCount = track.reduce((n, s) => n + s.length, 0);
  const weak = phase === 'recording' && lastAcc !== null && lastAcc > MAX_ACCURACY_M;
  const waiting = phase === 'recording' && pointCount === 0;

  return (
    <Screen
      title={t.title}
      back={phase !== 'saving'}
      // Går man ud under en tur, sættes den på pause og gemmes. Den kan fortsættes, når man kommer tilbage.
      onBack={() => {
        if (phase === 'recording') pause();
      }}
      backFallback="/training"
      withTabBar={false}
    >
      {phase === 'idle' && (
        <View style={styles.kinds} accessibilityRole="tablist">
          {ACTIVITY_KINDS.map((k) => (
            <Pressable
              key={k}
              onPress={() => setKind(k)}
              accessibilityRole="tab"
              accessibilityState={{ selected: k === kind }}
              style={[styles.kind, k === kind && styles.kindOn]}
            >
              <Text style={[styles.kindText, k === kind && styles.kindTextOn]}>{t.kinds[k]}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {phase === 'idle' && (
        <View style={styles.photo} importantForAccessibility="no-hide-descendants">
          <LivePhoto key={kind} photos={gpsPhotos(kind, values.sex)} />
        </View>
      )}

      {restored && <Text style={styles.notice}>{t.resumeFound}</Text>}

      <View style={styles.stats}>
        <Stat label={t.time} value={formatDuration(elapsedMs / 1000)} big />
        <View style={styles.statRow}>
          <Stat label={t.distance} value={`${km(summary.distanceM)} ${t.km}`} />
          {kind === 'ride' ? (
            <Stat label={t.speed} value={`${new Intl.NumberFormat(getNumberLocale(), { maximumFractionDigits: 1 }).format(speedKmh(summary.distanceM, summary.movingSec))} ${t.kmh}`} />
          ) : (
            <Stat label={t.pace} value={`${formatPace(pace)} ${t.perKm}`} />
          )}
        </View>
      </View>

      {ghost && (
        <View style={styles.followBox}>
          <Text style={styles.followText}>{t.following(ghost.name)}</Text>
          {phase !== 'idle' && (
            <Text style={styles.small}>{t.followProgress(km(summary.distanceM), km(ghost.distanceM))}</Text>
          )}
          {phase === 'idle' && (
            <Pressable onPress={() => router.setParams({ route: '' })} accessibilityRole="button" style={styles.followClear}>
              <Text style={styles.discardText}>{t.followClear}</Text>
            </Pressable>
          )}
        </View>
      )}

      {(phase !== 'idle' || pointCount > 0 || ghost) && (
        <RouteMap track={track} ghost={ghost?.track} follow={phase === 'recording'} accessibilityLabel={t.title} />
      )}

      {phase === 'idle' && !ghost && saved.length > 0 && (
        <View style={styles.savedBox}>
          <Text style={styles.savedTitle} accessibilityRole="header">
            {t.repeatTitle}
          </Text>
          {saved.map((r) => (
            <Pressable
              key={r.id}
              onPress={() => router.setParams({ route: r.id })}
              accessibilityRole="button"
              style={styles.savedRow}
            >
              <View style={styles.flex}>
                <Text style={styles.savedName}>{r.name}</Text>
                <Text style={styles.small}>{r.date}</Text>
              </View>
              <Text style={styles.savedGo}>{t.repeatPick}</Text>
            </Pressable>
          ))}
        </View>
      )}

      {waiting && <Text style={styles.notice}>{t.waitingGps}</Text>}
      {weak && <Text style={styles.warn}>{t.weakGps}</Text>}
      {phase === 'paused' && <Text style={styles.paused}>{t.paused}</Text>}
      {message && (
        <Text style={styles.warn} accessibilityLiveRegion="polite">
          {message}
        </Text>
      )}

      {denied && (
        <View style={styles.deniedBox}>
          <Text style={styles.notice}>{t.denied}</Text>
          <Button label={t.openSettings} variant="outline" onPress={() => Linking.openSettings()} />
        </View>
      )}

      {phase === 'idle' && <Button label={t.start} icon="play" onPress={begin} />}
      {phase === 'recording' && <Button label={t.pause} variant="outline" onPress={pause} />}
      {phase === 'paused' && (
        <>
          <Button label={t.resume} icon="play" onPress={begin} />
          <Button label={t.stop} variant="outline" onPress={finish} />
          <Pressable onPress={discard} accessibilityRole="button" style={styles.discard}>
            <Text style={styles.discardText}>{t.discard}</Text>
          </Pressable>
        </>
      )}
      {phase === 'recording' && <Button label={t.stop} variant="light" onPress={finish} />}
      {phase === 'saving' && <Text style={styles.notice}>{t.saving}</Text>}

      <View style={styles.screenOnRow}>
        <View style={styles.screenOnText}>
          <Text style={styles.screenOnLabel}>{t.screenOn}</Text>
          <Text style={styles.small}>{t.screenOnHint}</Text>
        </View>
        <ToggleSwitch value={screenOn} onChange={changeScreenOn} label={t.screenOn} />
      </View>

      <Text style={styles.small}>{background ? t.lockOk : t.keepOpen}</Text>
      <Text style={styles.small}>{t.privacy}</Text>
    </Screen>
  );
}

function Stat({ label, value, big = false }: { label: string; value: string; big?: boolean }) {
  return (
    <View style={[styles.stat, big && styles.statBig]} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={big ? styles.statValueBig : styles.statValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: { height: 180, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: colors.card },
  screenOnRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md },
  screenOnText: { flex: 1, gap: 2 },
  screenOnLabel: { fontSize: 15, fontWeight: '600', color: colors.text },
  flex: { flex: 1 },
  followBox: { backgroundColor: colors.lavender, borderRadius: radius.md, padding: spacing.md, gap: 4 },
  followText: { fontSize: 15, fontWeight: '700', color: colors.text },
  followClear: { minHeight: 32, justifyContent: 'center', alignSelf: 'flex-start' },
  savedBox: { backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: spacing.sm },
  savedTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  savedRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: MIN_TOUCH },
  savedName: { fontSize: 14, fontWeight: '600', color: colors.text },
  savedGo: { fontSize: 14, fontWeight: '600', color: colors.accentDark },
  kinds: { flexDirection: 'row', gap: spacing.sm },
  kind: {
    flex: 1,
    minHeight: MIN_TOUCH + 4,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kindOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  kindText: { fontSize: 15, fontWeight: '600', color: colors.text },
  kindTextOn: { color: '#FFFFFF' },
  stats: { gap: spacing.sm },
  statRow: { flexDirection: 'row', gap: spacing.sm },
  stat: { flex: 1, backgroundColor: colors.card, borderRadius: radius.md, padding: spacing.md, gap: 2 },
  statBig: { alignItems: 'center', backgroundColor: colors.lavender },
  statLabel: { fontSize: 13, color: colors.textMuted },
  statValue: { fontSize: 24, fontWeight: '700', color: colors.text },
  statValueBig: { fontSize: 44, fontWeight: '700', color: colors.text, fontVariant: ['tabular-nums'] },
  notice: { fontSize: 14, lineHeight: 20, color: colors.text },
  warn: { fontSize: 14, lineHeight: 20, color: colors.error, fontWeight: '600' },
  paused: { fontSize: 15, fontWeight: '700', color: colors.accentDark, textAlign: 'center' },
  deniedBox: { gap: spacing.sm, backgroundColor: colors.rose, borderRadius: radius.md, padding: spacing.md },
  discard: { minHeight: MIN_TOUCH, alignItems: 'center', justifyContent: 'center' },
  discardText: { fontSize: 14, fontWeight: '600', color: colors.error },
  small: { fontSize: 12, lineHeight: 18, color: colors.textMuted },
});
