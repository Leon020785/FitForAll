/**
 * "Nyt i FitForAll": en pop-up, når appen har fået noget nyt.
 * Tilføj en nyhed her (og tekster under tr.whatsNew.items) – den vises én gang for brugere,
 * der havde appen i forvejen. Nye brugere får ingen nyheder ved første start.
 */
import type { IconName } from '@/components/ui/Icon';

export type NewsId = 'ready-plans' | 'guide' | 'recipes' | 'identity' | 'plan-link' | 'coach-actions' | 'family';

export interface NewsItem {
  id: NewsId;
  icon: IconName;
  /** Hvor "Prøv det" fører hen. Uden href vises kun "Luk". */
  href?: string;
  /** false = forberedt, men funktionen er ikke klar endnu – vises ikke. */
  enabled: boolean;
}

/** Nyeste først. */
export const NEWS: readonly NewsItem[] = [
  // Familie og venner er ikke bygget endnu (se BACKLOG). Slå til, når funktionen er klar.
  { id: 'family', icon: 'people', enabled: false },
  { id: 'ready-plans', icon: 'recipe', href: '/ready-plans', enabled: true },
  { id: 'guide', icon: 'compass', href: '/', enabled: true },
  { id: 'recipes', icon: 'recipe', href: '/plan', enabled: true },
  { id: 'identity', icon: 'person', href: '/profile-identity', enabled: true },
  { id: 'plan-link', icon: 'swap', href: '/plan', enabled: true },
  { id: 'coach-actions', icon: 'sparkles', href: '/coach', enabled: true },
];

export function parseSeen(raw: string | null): NewsId[] {
  if (!raw) return [];
  try {
    const v: unknown = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is NewsId => NEWS.some((n) => n.id === x)) : [];
  } catch {
    return [];
  }
}

/** Nyheder, brugeren ikke har set endnu (kun dem, der er slået til). */
export function unseenNews(seen: readonly NewsId[], news: readonly NewsItem[] = NEWS): NewsItem[] {
  return news.filter((n) => n.enabled && !seen.includes(n.id));
}

/** Alle nyheder, der er slået til – til "Nyheder" i Profil. */
export function enabledNews(news: readonly NewsItem[] = NEWS): NewsItem[] {
  return news.filter((n) => n.enabled);
}
