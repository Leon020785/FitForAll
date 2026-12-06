import { Pedometer } from 'expo-sensors';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { useProfile } from '@/context/ProfileContext';
import { useTraining } from '@/context/TrainingContext';
import { getValue, setValue } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { validateProfile } from '@/lib/profile-validation';
import { extraStepKcal, gpsStepsEstimate } from '@/lib/steps';

/**
 * Telefonens skridttæller, delt i hele appen (én måling ad gangen).
 * iPhone: hele dagens skridt, også fra før appen blev åbnet.
 * Android: Expo kan kun tælle, mens appen er åben – det får brugeren at vide.
 * Skridttallet bliver på telefonen.
 */
export type StepsStatus = 'off' | 'undecided' | 'denied' | 'unavailable' | 'on';

interface StepsState {
  status: StepsStatus;
  steps: number;
}

const ENABLED_KEY = 'steps_enabled';
const androidKey = (day: string) => `steps_android:${day}`;

let state: StepsState = { status: 'undecided', steps: 0 };
let started = false;
let stopWatch: (() => void) | null = null;
const listeners = new Set<(s: StepsState) => void>();

function publish(next: Partial<StepsState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l(state));
}

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

async function startCounting() {
  stopWatch?.();
  stopWatch = null;
  if (!(await Pedometer.isAvailableAsync().catch(() => false))) return publish({ status: 'unavailable' });
  const perm = await Pedometer.requestPermissionsAsync().catch(() => null);
  if (!perm?.granted) return publish({ status: 'denied' });
  publish({ status: 'on' });

  if (Platform.OS === 'ios') {
    const refresh = async () => {
      const r = await Pedometer.getStepCountAsync(startOfToday(), new Date()).catch(() => null);
      if (r) publish({ steps: r.steps });
    };
    await refresh();
    // Opdater live, og hent forfra når appen kommer tilbage (fx næste dag).
    const sub = Pedometer.watchStepCount(() => {
      refresh();
    });
    const app = AppState.addEventListener('change', (s) => s === 'active' && refresh());
    stopWatch = () => {
      sub.remove();
      app.remove();
    };
    return;
  }

  // Android: læg skridt, mens appen er åben, til dagens gemte tal.
  let day = todayKey();
  let base = Number((await getValue(androidKey(day)).catch(() => null)) ?? 0) || 0;
  publish({ steps: base });
  let lastLive = 0;
  const sub = Pedometer.watchStepCount((r) => {
    if (todayKey() !== day) {
      day = todayKey();
      base = 0;
      lastLive = r.steps;
    }
    const total = base + Math.max(0, r.steps - lastLive);
    publish({ steps: total });
    setValue(androidKey(day), String(total)).catch(() => undefined);
  });
  stopWatch = () => sub.remove();
}

async function init() {
  if (started) return;
  started = true;
  const raw = await getValue(ENABLED_KEY).catch(() => null);
  if (raw === '1') await startCounting();
  else publish({ status: raw === '0' ? 'off' : 'undecided' });
}

export async function setStepsEnabled(on: boolean) {
  await setValue(ENABLED_KEY, on ? '1' : '0').catch(() => undefined);
  if (on) await startCounting();
  else {
    stopWatch?.();
    stopWatch = null;
    publish({ status: 'off', steps: 0 });
  }
}

/** Efter "Slet alle mine data": stop og glem. */
export function resetSteps() {
  stopWatch?.();
  stopWatch = null;
  started = false;
  state = { status: 'undecided', steps: 0 };
}

export function useSteps(): StepsState & { setEnabled: (on: boolean) => Promise<void>; android: boolean } {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    init();
    return () => {
      listeners.delete(setS);
    };
  }, []);
  const setEnabled = useCallback((on: boolean) => setStepsEnabled(on), []);
  return { ...s, setEnabled, android: Platform.OS === 'android' };
}

/** Dagens skridt + ekstra forbrænding (kun skridt over hverdagens niveau og uden GPS-ture). */
export function useStepBurn(): { steps: number; extraKcal: number; on: boolean } {
  const { status, steps } = useSteps();
  const { values, activity } = useProfile();
  const { entries } = useTraining();
  const profile = validateProfile(values);
  if (status !== 'on') return { steps: 0, extraKcal: 0, on: false };
  return {
    steps,
    on: true,
    extraKcal: extraStepKcal({
      steps,
      weightKg: profile.ok ? profile.body.weightKg : null,
      activity,
      gpsSteps: gpsStepsEstimate(entries),
    }),
  };
}
