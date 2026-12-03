import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { activeDays } from '@/lib/db';
import { todayKey } from '@/lib/food-log/food-log';
import { computeStreak } from '@/lib/streak';

/** Dage i træk med logget mad eller træning. Opdateres, hver gang skærmen vises. */
export function useStreak(): number {
  const [streak, setStreak] = useState(0);
  useFocusEffect(
    useCallback(() => {
      activeDays()
        .then((days) => setStreak(computeStreak(days, todayKey())))
        .catch(() => setStreak(0));
    }, []),
  );
  return streak;
}
