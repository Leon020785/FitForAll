/**
 * Brugerens sport(er). Coachen bruger dem til at lave planer, der passer til sporten,
 * og Træning viser genveje til at logge dem.
 */
export const SPORTS = [
  'strength', 'running', 'cycling', 'swimming', 'boxing', 'football', 'yoga', 'walking', 'crossfit',
  'padel', 'tennis', 'basketball', 'handball', 'badminton', 'volleyball', 'golf', 'dance', 'hiking',
] as const;
export type Sport = (typeof SPORTS)[number];

export const MAX_SPORTS = 3;

/** Læser en gemt liste sikkert: kun kendte sportsgrene, ingen dubletter, højst MAX_SPORTS. */
export function parseSports(raw: unknown): Sport[] {
  if (!Array.isArray(raw)) return [];
  const result: Sport[] = [];
  for (const s of raw) {
    if ((SPORTS as readonly string[]).includes(s) && !result.includes(s as Sport)) result.push(s as Sport);
    if (result.length === MAX_SPORTS) break;
  }
  return result;
}

/** Tilføjer eller fjerner en sport. Er der allerede MAX_SPORTS valgt, sker der intet ved tilføj. */
export function toggleSport(current: Sport[], sport: Sport): Sport[] {
  if (current.includes(sport)) return current.filter((s) => s !== sport);
  return current.length >= MAX_SPORTS ? current : [...current, sport];
}

/** Hvad coachen skal vide om hver sport (til systembeskeden). */
const COACH_HINTS: Record<Sport, string> = {
  strength: 'Styrketræning i fitnesscenter.',
  running: 'Løb: styrk ben, hofter og core for at forebygge skader; byg distance gradvist (højst ca. 10 % mere pr. uge).',
  cycling: 'Cykling: styrk ben, baller og core; husk ryg og overkrop, der ofte er svage hos cyklister.',
  swimming: 'Svømning: styrketræning på land for skuldre (rotator cuff), ryg, core og ben; log gerne distance og stilart (fx 1.500 m crawl).',
  boxing: 'Boksning/kampsport: kondition i intervaller (runder), core, rotation, benarbejde og skulderstabilitet.',
  football: 'Fodbold/holdsport: sprint, retningsskift, ben- og hoftestyrke, baglår (nordic hamstrings) og balance.',
  yoga: 'Yoga: bevægelighed og balance; suppler gerne med let styrke.',
  walking: 'Gåture: skridt og tempo; styrk ben og balance; godt for alle aldre.',
  crossfit: 'CrossFit: korte, intense WODs med tunge løft, gymnastik og kondition; prioritér teknik og skadesforebyggelse (skuldre, lænd).',
  padel: 'Padel: hurtige retningsskift, slag over hovedet; styrk skuldre (rotator cuff), underarm/albue, ben og core; forebyg knæ- og ankelskader.',
  tennis: 'Tennis: fodarbejde, rotation og slag; styrk skuldre (rotator cuff), underarm, hofter og core; forebyg tennisalbue og skulderskader.',
  basketball: 'Basketball: spring, sprint og retningsskift; styrk ben og ankler, træn bløde landinger; forebyg ankel- og knæskader.',
  handball: 'Håndbold: sprint, retningsskift og kast; styrk kasteskulderen (rotator cuff), baglår (nordic hamstrings) og core; forebyg knæskader.',
  badminton: 'Badminton: hurtige udfald, spring og slag over hovedet; styrk ben, skulder og core; forebyg akillessene- og knæskader.',
  volleyball: 'Volleyball: spring og slag over hovedet; træn sikre landinger, styrk skuldre, knæ (patellasene) og ankler.',
  golf: 'Golf: rotation og bevægelighed i hofter og øvre ryg; styrk core og baller for at skåne lænden; en runde er også en god gåtur.',
  dance: 'Dans: balance, bevægelighed og udholdenhed; styrk ben, fødder/ankler og core.',
  hiking: 'Vandring: lange ture, gerne bakker; styrk ben, læg og balance; byg distancen gradvist op.',
};

/** Linjer til coachens systembesked. Tom liste, hvis brugeren ikke har valgt nogen sport. */
export function sportsPromptLines(sports: Sport[]): string[] {
  if (sports.length === 0) return [];
  return [
    `- Brugerens sport: ${sports.join(', ')}. Tilpas træningsplaner og råd til sporten:`,
    ...sports.map((s) => `  · ${COACH_HINTS[s]}`),
  ];
}

/** Sportsgrene, coachen skal lave en særlig plan til (styrketræning er standard i appen). */
export function sportsForPlan(sports: Sport[]): Sport[] {
  return sports.filter((s) => s !== 'strength');
}
