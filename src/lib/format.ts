/** Runder kcal til nærmeste 5 – tallet er et estimat, så flere decimaler giver falsk præcision. */
export function roundKcal(kcal: number): number {
  return Math.round(kcal / 5) * 5;
}

let numberLocale = 'da-DK';

/** Sættes af i18n, så tal vises som brugeren er vant til (da: 1.815, sv: 1 815, en: 1,815). */
export function setNumberLocale(locale: string): void {
  numberLocale = locale;
}

export function getNumberLocale(): string {
  return numberLocale;
}

/** Formaterer et tal med tusindtalsseparator efter brugerens sprog. */
export function formatNumber(value: number, locale = numberLocale): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(value);
}
