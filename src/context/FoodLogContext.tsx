import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  parseStoredLog,
  serializeLog,
  sumEntries,
  toEntries,
  todayKey,
  type DayLog,
  type DayPart,
  type FoodEntry,
  type FoodItem,
} from '@/lib/food-log/food-log';
import { markActiveDay, setValue } from '@/lib/db';
import { loadChunked, saveChunked } from '@/lib/secure-chunks';

const KEY = 'foodlog_v1';

interface FoodLogValue {
  /** Kun dagens linjer – en log fra i går vises aldrig. */
  entries: FoodEntry[];
  /** Returnerer de nye linjers id'er (så de kan fortrydes). */
  addItems: (items: FoodItem[], source: FoodEntry['source'], part?: DayPart) => string[];
  removeEntry: (id: string) => void;
  /** Flyt en linje til en anden del af dagen. */
  moveEntry: (id: string, part: DayPart) => void;
}

const FoodLogContext = createContext<FoodLogValue | null>(null);

/**
 * Dagens madlog. Gemmes krypteret på telefonen (sundhedsdata), ligesom profilen.
 */
export function FoodLogProvider({ children }: { children: ReactNode }) {
  const [log, setLog] = useState<DayLog>({ date: todayKey(), entries: [] });
  const [loaded, setLoaded] = useState(false);
  const [chunkCount, setChunkCount] = useState(0);

  useEffect(() => {
    loadChunked(KEY)
      .then((raw) => {
        const stored = parseStoredLog(raw, todayKey());
        if (stored) setLog(stored);
      })
      .catch(() => {
        // Kan loggen ikke læses, starter dagen bare tom.
      })
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    saveChunked(KEY, serializeLog(log), chunkCount)
      .then(setChunkCount)
      .catch(() => {
        // Fejl ved gem må ikke vælte appen; næste ændring prøver igen.
      });
    // Dagens totaler gemmes også pr. dato, så ugerapporten til træneren kan vise mad pr. dag.
    const totals = sumEntries(log.entries);
    setValue(`food_day:${log.date}`, JSON.stringify({ kcal: Math.round(totals.kcal), proteinG: Math.round(totals.proteinG) })).catch(
      () => undefined,
    );
    // chunkCount med vilje udeladt: den ændres kun af selve gemningen.
  }, [loaded, log]);

  const value = useMemo<FoodLogValue>(() => {
    const today = todayKey();
    // Har appen været åben hen over midnat, er gårsdagens linjer ikke "i dag".
    const entries = log.date === today ? log.entries : [];
    return {
      entries,
      addItems: (items, source, part) => {
        markActiveDay(todayKey()).catch(() => undefined);
        const created = toEntries(items, source, new Date(), part);
        setLog((prev) => {
          const now = todayKey();
          const base = prev.date === now ? prev.entries : [];
          return { date: now, entries: [...base, ...created] };
        });
        return created.map((e) => e.id);
      },
      removeEntry: (id) => setLog((prev) => ({ ...prev, entries: prev.entries.filter((e) => e.id !== id) })),
      moveEntry: (id, part) =>
        setLog((prev) => ({ ...prev, entries: prev.entries.map((e) => (e.id === id ? { ...e, part } : e)) })),
    };
  }, [log]);

  return <FoodLogContext.Provider value={value}>{children}</FoodLogContext.Provider>;
}

export function useFoodLog(): FoodLogValue {
  const value = useContext(FoodLogContext);
  if (!value) throw new Error('useFoodLog skal bruges inde i FoodLogProvider');
  return value;
}
