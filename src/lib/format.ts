/** Runder kcal til nærmeste 5 – tallet er et estimat, så flere decimaler giver falsk præcision. */
export function roundKcal(kcal: number): number {
  return Math.round(kcal / 5) * 5;
}

/** Formaterer et tal med dansk tusindtalsseparator, fx 1815 → "1.815". */
export function formatNumber(value: number, locale = 'da-DK'): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(value);
}
