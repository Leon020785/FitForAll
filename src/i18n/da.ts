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
  profile: {
    title: 'Fortæl os lidt om dig',
    sex: 'Køn',
    female: 'Kvinde',
    male: 'Mand',
    age: 'Alder (år)',
    height: 'Højde (cm)',
    weight: 'Vægt (kg)',
    activity: 'Hvor aktiv er du i en almindelig uge?',
    activityLevels: {
      sedentary: 'Stillesiddende',
      light: 'Let aktiv',
      moderate: 'Moderat aktiv',
      active: 'Aktiv',
      veryActive: 'Meget aktiv',
    },
    errors: {
      required: 'Udfyld feltet',
      notNumber: 'Skriv et tal, fx 70 eller 70,5',
      outOfRange: (min: number, max: number) => `Skal være mellem ${min} og ${max}`,
    },
    fillInHint: 'Udfyld felterne, så beregner vi dit ligevægtsindtag.',
  },
  detailLevel: {
    question: 'Hvor mange detaljer vil du se?',
    levels: { simple: 'Enkel', medium: 'Mellem', detailed: 'Detaljeret' },
  },
  diet: {
    question: 'Hvordan spiser du?',
    types: {
      omnivore: 'Altædende',
      vegetarian: 'Vegetar',
      vegan: 'Veganer',
      pescetarian: 'Pescetar',
      carnivore: 'Carnivore',
      keto: 'Keto',
      other: 'Andet',
    },
    excludeQuestion: 'Mad du ikke tåler eller ikke kan lide',
    excludePlaceholder: 'Fx fisk eller nødder',
    add: 'Tilføj',
    removeLabel: (food: string) => `Fjern ${food}`,
  },
} as const;
