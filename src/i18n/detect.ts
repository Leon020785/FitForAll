/**
 * Vælger appens sprog. Ren logik uden telefon-afhængigheder, så den kan testes.
 * Rækkefølge: brugerens eget valg → telefonens sprog → engelsk.
 */
export const LANGUAGES = ['da', 'sv', 'en', 'ar', 'de'] as const;
export type Language = (typeof LANGUAGES)[number];
export type LanguageChoice = Language | 'auto';

/** Sprog, der skrives fra højre mod venstre. */
export const RTL_LANGUAGES: readonly string[] = ['ar'];

/**
 * Sprogenes navn på deres eget sprog (sådan står de i listen, uanset appens sprog),
 * så man altid kan finde sit eget sprog.
 */
export const LANGUAGE_NAMES: Record<string, string> = {
  da: 'Dansk',
  sv: 'Svenska',
  en: 'English',
  ar: 'العربية',
  de: 'Deutsch',
  tr: 'Türkçe',
  th: 'ไทย',
  nb: 'Norsk',
  fi: 'Suomi',
  pl: 'Polski',
  es: 'Español',
  fr: 'Français',
};

/** Telefon-koder, der hører til et af vores sprog. Første sprog, appen har, bruges. */
const ALIASES: Record<string, string[]> = {
  nb: ['nb', 'da'],
  nn: ['nb', 'da'],
  no: ['nb', 'da'],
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
    const alias = (ALIASES[c] ?? []).find(isLanguage);
    if (alias) return alias as Language;
  }
  return 'en';
}
