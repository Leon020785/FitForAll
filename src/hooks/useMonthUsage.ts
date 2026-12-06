import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { EMPTY_MONTH, type MonthUsage } from '@/lib/ai/usage';
import { loadMonthUsage, subscribeUsage } from '@/lib/ai/usage-store';

/** Denne måneds AI-forbrug; opdateres når skærmen vises, og når et nyt svar kommer. */
export function useMonthUsage(): MonthUsage {
  const [usage, setUsage] = useState<MonthUsage>(EMPTY_MONTH);
  const reload = useCallback(() => {
    loadMonthUsage().then(setUsage);
  }, []);
  useFocusEffect(reload);
  useEffect(() => subscribeUsage(reload), [reload]);
  return usage;
}
