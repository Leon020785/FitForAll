import * as SecureStore from 'expo-secure-store';
import { useEffect, useState } from 'react';

import { enabledNews, NEWS, parseSeen, unseenNews, type NewsItem } from '@/lib/whats-new';

/** Hvilke nyheder brugeren har set. Husket på telefonen. */
export const NEWS_KEY = 'whats_new_v1';

function readSeen() {
  try {
    return parseSeen(SecureStore.getItem(NEWS_KEY));
  } catch {
    return [];
  }
}

function writeSeen(ids: string[]) {
  try {
    SecureStore.setItem(NEWS_KEY, JSON.stringify(ids));
  } catch {
    // Ikke kritisk: værst tænkeligt vises en nyhed én gang mere.
  }
}

/** Nye brugere skal ikke have "nyheder" om alt det, appen allerede kan. Kaldes efter velkomsten. */
export function markAllNewsSeen(): void {
  writeSeen(NEWS.map((n) => n.id));
}

let shown: NewsItem[] | null = null;
const listeners = new Set<(items: NewsItem[] | null) => void>();
const publish = (items: NewsItem[] | null) => {
  shown = items;
  listeners.forEach((l) => l(shown));
};

/** Vis nye nyheder (én gang pr. nyhed). */
export function showUnseenNews(): void {
  const items = unseenNews(readSeen());
  if (items.length > 0) publish(items);
}

/** "Nyheder" i Profil: vis alle igen. */
export function showAllNews(): void {
  const items = enabledNews();
  if (items.length > 0) publish(items);
}

/** Luk pop-up'en og husk, at nyhederne er set. */
export function closeNews(): void {
  if (shown) writeSeen([...new Set([...readSeen(), ...shown.map((n) => n.id)])]);
  publish(null);
}

export function useWhatsNew(): NewsItem[] | null {
  const [items, setItems] = useState(shown);
  useEffect(() => {
    listeners.add(setItems);
    return () => {
      listeners.delete(setItems);
    };
  }, []);
  return items;
}
