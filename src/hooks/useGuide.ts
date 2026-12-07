import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { getValue, hasAnyRow, setValue } from '@/lib/db';
import { parseGuideState, type GuideGoal, type GuideState } from '@/lib/guide';

/** Gemt på telefonen (kv-tabellen), så "Slet alle mine data" også sletter det. */
const KEY = 'guide_v1';
/** Samme nøgle som ugemålet i WeeklyGoalCard. */
const WEEK_GOAL_KEY = 'weekly_goal';

let state: GuideState & { loaded: boolean } = { goal: null, hidden: false, loaded: false };
const listeners = new Set<(s: typeof state) => void>();

function publish(next: Partial<typeof state>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l(state));
}

function save() {
  setValue(KEY, JSON.stringify({ goal: state.goal, hidden: state.hidden })).catch(() => undefined);
}

export function setGuideGoal(goal: GuideGoal | null) {
  publish({ goal, hidden: false });
  save();
}

export function setGuideHidden(hidden: boolean) {
  publish({ hidden });
  save();
}

/** Efter "Slet alle mine data". */
export function resetGuide() {
  publish({ goal: null, hidden: false, loaded: false });
}

/** Valgt mål og om kortet er skjult. */
export function useGuide() {
  const [s, setS] = useState(state);
  useEffect(() => {
    listeners.add(setS);
    if (!state.loaded) {
      getValue(KEY)
        .then((raw) => publish({ ...parseGuideState(raw), loaded: true }))
        .catch(() => publish({ loaded: true }));
    }
    return () => {
      listeners.delete(setS);
    };
  }, []);
  return s;
}

/** Det, guiden selv skal slå op: ugemål, første træning og første GPS-tur. Opdateres, når skærmen vises. */
export function useGuideHistory() {
  const [h, setH] = useState({ hasWeekGoal: false, hasWorkout: false, hasTrip: false });
  useFocusEffect(
    useCallback(() => {
      Promise.all([getValue(WEEK_GOAL_KEY), hasAnyRow('workouts'), hasAnyRow('routes')])
        .then(([goal, workouts, trips]) =>
          setH({ hasWeekGoal: goal !== null, hasWorkout: workouts, hasTrip: trips }),
        )
        .catch(() => undefined);
    }, []),
  );
  return h;
}
