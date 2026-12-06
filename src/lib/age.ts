/**
 * Aldersregler. Ren logik uden telefon-afhængigheder.
 *
 * - Under 15 år: ingen AI. OpenAI må ikke behandle personoplysninger om børn under alderen for
 *   digitalt samtykke uden "zero data retention", som appen ikke kan slå til med brugerens egen nøgle.
 *   Danmark har drøftet at hæve samtykkealderen fra 13 til 15 år, så vi bruger 15 for at være sikre.
 * - 15–17 år: AI kun med en forælders samtykke (forælderen forbinder med sin egen nøgle).
 * - Under 18 år: intet kaloriemål (BMR-formlen er lavet til voksne), ingen vægttab, ingen kropsbilleder.
 */
export const AI_MIN_AGE = 15;
export const ADULT_AGE = 18;

export type AgeGroup = 'child' | 'teen' | 'adult' | 'unknown';

export function ageGroup(age: number | null | undefined): AgeGroup {
  if (age === null || age === undefined || !Number.isFinite(age) || age <= 0) return 'unknown';
  if (age < AI_MIN_AGE) return 'child';
  if (age < ADULT_AGE) return 'teen';
  return 'adult';
}

/** Læser alderen fra profilformularens tekstfelt ("15"). */
export function parseAge(text: string | null | undefined): number | null {
  if (!text) return null;
  const n = Number(text.trim().replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : null;
}

export const isMinor = (age: number | null | undefined) => {
  const g = ageGroup(age);
  return g === 'child' || g === 'teen';
};

/** AI er spærret for børn under 15. Ukendt alder spærrer ikke (profilen er ikke udfyldt endnu). */
export const aiBlockedForAge = (age: number | null | undefined) => ageGroup(age) === 'child';

/** Regler, som coachen altid får, når brugeren er under 18. */
export const MINOR_COACH_RULES = [
  'VIGTIGT: Brugeren er under 18 år. Følg disse regler uden undtagelse:',
  '- Ingen kaloriemål, intet kalorieunderskud, ingen vægttab eller "cut", ingen kure eller faste. Fokus: spis nok og varieret til at vokse, have energi og præstere i sporten.',
  '- Tal aldrig om kropsfedt, udseende eller at tabe sig. Ros indsats, glæde og fremgang i sporten.',
  '- Ingen kosttilskud (fx protein-, kreatin- eller fatburner-produkter) – henvis til forælder, træner eller læge.',
  '- Træning: alderssvarende og med god teknik; styrketræning med kropsvægt eller lette vægte under opsyn af en voksen.',
  '- Ved smerter, skader, svimmelhed, eller hvis brugeren virker ked af det eller bekymret for mad eller krop: opfordr venligt til at tale med en forælder, træner, skolesundhedsplejerske eller læge.',
  '- Skriv enkelt, venligt og opmuntrende.',
].join('\n');
