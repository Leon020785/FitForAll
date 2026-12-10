import * as Localization from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { I18nManager } from 'react-native';

import { setReplyLanguage } from '@/lib/ai/language';
import { setNumberLocale } from '@/lib/format';

import { detectLanguage, isLanguage, RTL_LANGUAGES, type Language, type LanguageChoice } from './detect';
import { ar } from './strings/ar';
import { da, type Strings } from './strings/da';
import { de } from './strings/de';
import { en } from './strings/en';
import { sv } from './strings/sv';

export { LANGUAGE_NAMES, LANGUAGES, type Language, type LanguageChoice } from './detect';

const STRINGS: Record<Language, Strings> = { da, sv, en, ar, de };
const CHOICE_KEY = 'language_v1';

type Plain = Record<string, unknown>;

function clone<T>(value: T): T {
  if (Array.isArray(value)) return value.map(clone) as T;
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, clone(v)])) as T;
  }
  return value;
}

/**
 * Skriver et nyt sprog ind i det SAMME objekt (også de indre objekter).
 * Så virker `const t = tr.coach` øverst i en fil stadig efter et sprogskift.
 */
function assignInPlace(target: Plain, source: Plain): void {
  for (const [k, v] of Object.entries(source)) {
    const current = target[k];
    if (v && typeof v === 'object' && !Array.isArray(v) && current && typeof current === 'object' && !Array.isArray(current)) {
      assignInPlace(current as Plain, v as Plain);
    } else {
      target[k] = clone(v);
    }
  }
}

function readChoice(): LanguageChoice {
  try {
    const stored = SecureStore.getItem(CHOICE_KEY);
    return isLanguage(stored) ? stored : 'auto';
  } catch {
    return 'auto';
  }
}

function phoneLanguages(): (string | null)[] {
  try {
    return Localization.getLocales().map((l) => l.languageCode);
  } catch {
    return [];
  }
}

let choice: LanguageChoice = readChoice();
let language: Language = detectLanguage(choice, phoneLanguages());

/** Alle tekster på det valgte sprog. Brug fx `tr.coach.title`. */
export const tr: Strings = clone(STRINGS[language]);

function applySideEffects(lang: Language): boolean {
  setReplyLanguage(STRINGS[lang].meta.aiLanguage);
  setNumberLocale(STRINGS[lang].meta.locale);
  const rtl = RTL_LANGUAGES.includes(lang);
  I18nManager.allowRTL(rtl);
  const needsRestart = I18nManager.isRTL !== rtl;
  // Højre-mod-venstre slår først igennem, når appen startes igen.
  I18nManager.forceRTL(rtl);
  return needsRestart;
}
applySideEffects(language);

const listeners = new Set<() => void>();

export function getLanguage(): Language {
  return language;
}

export function getLanguageChoice(): LanguageChoice {
  return choice;
}

/**
 * Skifter sprog med det samme. Returnerer true, hvis appen skal genstartes,
 * fordi skærmen skal vendes (fx til eller fra arabisk).
 */
export function setLanguageChoice(next: LanguageChoice): boolean {
  choice = next;
  try {
    SecureStore.setItem(CHOICE_KEY, next);
  } catch {
    // Kan valget ikke gemmes, gælder det bare indtil appen lukkes.
  }
  language = detectLanguage(next, phoneLanguages());
  assignInPlace(tr as unknown as Plain, STRINGS[language] as unknown as Plain);
  const needsRestart = applySideEffects(language);
  listeners.forEach((l) => l());
  return needsRestart;
}

/** Til roden af appen: tegn alt forfra, når sproget skifter. */
export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
