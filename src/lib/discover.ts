/**
 * "Opdag appen": funktioner, som nye brugere let overser. Kortet på I dag viser
 * én ad gangen, og coachen kan foreslå dem med en knap ([[open:id]] i svaret).
 * En funktion vises ikke igen, når brugeren har prøvet den.
 */

export const FEATURES = [
  'gps',
  'machine',
  'shopping',
  'vitamins',
  'history',
  'stretch',
  'photos',
  'eatingTimes',
  'sport',
  'trainer',
  'import',
  'privacy',
] as const;
export type FeatureId = (typeof FEATURES)[number];

export interface FeatureContext {
  /** Under 18: ingen kropsbilleder. */
  minor: boolean;
  /** Har forbundet sin egen AI (kræves til maskinefoto). */
  hasAi: boolean;
  /** Har en kostplan i dag (kræves til indkøbslisten). */
  hasMealPlan: boolean;
}

export const isFeatureId = (x: unknown): x is FeatureId => (FEATURES as readonly unknown[]).includes(x);

/** Kan funktionen bruges lige nu af denne bruger? */
export function featureAvailable(id: FeatureId, ctx: FeatureContext): boolean {
  if (id === 'machine') return ctx.hasAi;
  if (id === 'shopping') return ctx.hasMealPlan;
  if (id === 'photos') return !ctx.minor;
  return true;
}

/** Funktioner, som brugeren ikke har prøvet endnu, i fast rækkefølge. */
export function pendingFeatures(done: readonly string[], ctx: FeatureContext): FeatureId[] {
  return FEATURES.filter((id) => !done.includes(id) && featureAvailable(id, ctx));
}

/** Læser den gemte liste over prøvede funktioner. Ugyldige data giver en tom liste. */
export function parseDone(raw: string | null): FeatureId[] {
  if (!raw) return [];
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter(isFeatureId) : [];
  } catch {
    return [];
  }
}

const TAG = /\[\[open:([a-zA-Z]+)\]\]/g;

/** Fjerner [[open:id]] fra coachens svar og giver den første gyldige funktion tilbage. */
export function extractFeatureTag(text: string): { text: string; feature: FeatureId | null } {
  let feature: FeatureId | null = null;
  const clean = text.replace(TAG, (_m, id: string) => {
    if (!feature && isFeatureId(id)) feature = id;
    return '';
  });
  return { text: clean.replace(/[ \t]+\n/g, '\n').trim(), feature };
}

/** Beskrivelse til AI'en (systembeskeden er på dansk; svaret følger brugerens sprog). */
const PROMPT_TEXT: Record<FeatureId, string> = {
  gps: 'optag løb, cykeltur eller gåtur med GPS (kort, tempo, km-tider)',
  machine: 'tag et billede af en træningsmaskine – coachen viser, hvordan den bruges, og den kan føjes til planen',
  shopping: 'indkøbsliste ud fra dagens kostplan',
  vitamins: 'egen vitaminliste, som brugeren krydser af hver dag',
  history: 'træningshistorik og personlige rekorder',
  stretch: 'udstrækning efter træning med timer, valgt ud fra de trænede muskler',
  photos: 'fremskridtsbilleder med før/efter-sammenligning (gemmes kun på telefonen)',
  eatingTimes: 'egne spisetider, fx for natarbejde eller sene spisere',
  sport: 'vælg sin sport, så planer og råd passer til den',
  trainer: 'samarbejde med en personlig træner: send rapport, få plan',
  import: 'indsæt en kode med en plan fra en træner',
  privacy: 'se og styr, hvad der sker med ens data',
};

export function featurePromptLines(ctx: FeatureContext): string[] {
  const available = FEATURES.filter((id) => featureAvailable(id, ctx));
  return [
    'Appens funktioner, som brugeren kan åbne med en knap:',
    ...available.map((id) => `- ${id}: ${PROMPT_TEXT[id]}`),
    'Passer en af dem tydeligt til det, brugeren spørger om, så nævn den kort og skriv [[open:id]] (fx [[open:shopping]]) på en linje for sig sidst i svaret. Højst én pr. svar, og kun når den hjælper – ikke i hvert svar. Appen viser en knap i stedet for koden.',
  ];
}
