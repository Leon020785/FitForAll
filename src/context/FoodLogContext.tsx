import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  parseStoredLog,
  serializeLog,
  splitIntoChunks,
  toEntries,
  todayKey,
  type DayLog,
  type FoodEntry,
  type FoodItem,
} from '@/lib/food-log/food-log';

const KEY = 'foodlog_v1';

interface FoodLogValue {
  /** Kun dagens linjer – en log fra i går vises aldrig. */
  entries: FoodEntry[];
  addItems: (items: FoodItem[], source: FoodEntry['source']) => void;
  removeEntry: (id: string) => void;
}

const FoodLogContext = createContext<FoodLogValue | null>(null);

/** Læser en tekst, der er gemt i flere stykker. Mangler et stykke, giver det null. */
async function loadChunked(): Promise<string | null> {
  const count = Number(await SecureStore.getItemAsync(`${KEY}_n`));
  if (!Number.isInteger(count) || count < 1) return null;
  const parts = await Promise.all(Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${KEY}_${i}`)));
  return parts.every((p) => p !== null) ? parts.join('') : null;
}

async function saveChunked(text: string, previousCount: number): Promise<number> {
  const chunks = splitIntoChunks(text);
  await Promise.all(chunks.map((c, i) => SecureStore.setItemAsync(`${KEY}_${i}`, c)));
  await SecureStore.setItemAsync(`${KEY}_n`, String(chunks.length));
  // Ryd stykker, der er tilovers fra en længere log.
  for (let i = chunks.length; i < previousCount; i++) await SecureStore.deleteItemAsync(`${KEY}_${i}`);
  return chunks.length;
}

/**
 * Dagens madlog. Gemmes krypteret på telefonen (sundhedsdata), ligesom profilen.
 */
export function FoodLogProvider({ children }: { children: ReactNode }) {
  const [log, setLog] = useState<DayLog>({ date: todayKey(), entries: [] });
  const [loaded, setLoaded] = useState(false);
  const [chunkCount, setChunkCount] = useState(0);

  useEffect(() => {
    loadChunked()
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
    saveChunked(serializeLog(log), chunkCount)
      .then(setChunkCount)
      .catch(() => {
        // Fejl ved gem må ikke vælte appen; næste ændring prøver igen.
      });
    // chunkCount med vilje udeladt: den ændres kun af selve gemningen.
  }, [loaded, log]);

  const value = useMemo<FoodLogValue>(() => {
    const today = todayKey();
    // Har appen været åben hen over midnat, er gårsdagens linjer ikke "i dag".
    const entries = log.date === today ? log.entries : [];
    return {
      entries,
      addItems: (items, source) =>
        setLog((prev) => {
          const now = todayKey();
          const base = prev.date === now ? prev.entries : [];
          return { date: now, entries: [...base, ...toEntries(items, source)] };
        }),
      removeEntry: (id) => setLog((prev) => ({ ...prev, entries: prev.entries.filter((e) => e.id !== id) })),
    };
  }, [log]);

  return <FoodLogContext.Provider value={value}>{children}</FoodLogContext.Provider>;
}

export function useFoodLog(): FoodLogValue {
  const value = useContext(FoodLogContext);
  if (!value) throw new Error('useFoodLog skal bruges inde i FoodLogProvider');
  return value;
}
