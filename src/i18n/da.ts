/**
 * Danske tekster. Al tekst, brugeren ser, ligger her og ikke i komponenterne,
 * så flere sprog kan tilføjes senere (NFK-11).
 */
export const da = {
  tdee: {
    screenTitle: 'Dit ligevægtsindtag',
    label: 'Dit ligevægtsindtag',
    unit: 'kcal om dagen',
    explanation:
      'Spiser du mindre, taber du dig. Spiser du mere, tager du på. Vi justerer tallet, når vi ser din vægt over tid.',
    showCalculation: 'Sådan har vi regnet',
    hideCalculation: 'Skjul beregningen',
    restLine: (kcal: string) => `Hvile: ca. ${kcal} kcal – det bruger din krop, selv når du ligger stille.`,
    activityLine: (factor: string) => `Aktivitet: × ${factor} for din hverdag og træning.`,
    estimateNote: 'Tallet er et estimat ud fra Mifflin-St Jeor-formlen.',
  },
} as const;
