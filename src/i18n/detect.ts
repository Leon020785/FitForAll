/**
 * Vælger appens sprog. Ren logik uden telefon-afhængigheder, så den kan testes.
 * Rækkefølge: brugerens eget valg → telefonens sprog → engelsk.
 */
export const LANGUAGES = ['da', 'sv', 'en', 'ar'] as const;
export type Language = (typeof LANGUAGES)[number];
export type LanguageChoice = Language | 'auto';

/** Sprog, der skrives fra højre mod venstre. */
export const RTL_LANGUAGES: readonly Language[] = ['ar'];

/** Nært beslægtede sprog, som vi viser på et sprog, vi har. */
const ALIASES: Record<string, Language> = {
  nb: 'da',
  nn: 'da',
  no: 'da',
};

export function isLanguage(value: unknown): value is Language {
  return typeof value === 'string' && (LANGUAGES as readonly string[]).includes(value);
}

/** phoneLanguages: telefonens foretrukne sprog i rækkefølge, fx ["sv", "en"]. */
export function detectLanguage(choice: string | null, phoneLanguages: (string | null)[]): Language {
  if (isLanguage(choice)) return choice;
  for (const code of phoneLanguages) {
    const c = (code ?? '').toLowerCase();
    if (isLanguage(c)) return c;
    if (ALIASES[c]) return ALIASES[c];
  }
  return 'en';
}
