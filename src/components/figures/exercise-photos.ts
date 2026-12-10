/**
 * Billeder af øvelser (startstilling og slutstilling), lavet med ChatGPT-billeder.
 * OpenAI's vilkår: brugeren ejer det, der bliver lavet (Output), og må bruge det kommercielt.
 * Findes der billeder til en bevægelse, vises de i stedet for streg-figuren.
 */
import type { ImageSourcePropType } from 'react-native';


type Pair = readonly [ImageSourcePropType, ImageSourcePropType];
/** Et animeret billede (WebP) med hele bevægelsen – eller et par: start og slut. */
export type ExerciseMedia = { anim: ImageSourcePropType } | { pair: Pair };

/**
 * Nøglen er skabelonøvelsens id (fx "frontSquat") eller en bevægelse (fx "squat") som reserve.
 * m = mand, f = kvinde. Numrene i kommentarerne følger dokumentet "FitForAll – billedprompts til øvelser".
 */
export const EXERCISE_PHOTOS: Record<string, { m?: ExerciseMedia; f?: ExerciseMedia }> = {
  // 1 Dødløft
  deadlift: {
    m: {
      pair: [require('../../../assets/images/exercise/deadlift-a.webp'), require('../../../assets/images/exercise/deadlift-b.webp')],
    },
    f: { anim: require('../../../assets/images/exercise/deadlift-f.webp') },
  },
  // 2 Squat
  squat: {
    m: { anim: require('../../../assets/images/exercise/squat-m.webp') },
    f: { anim: require('../../../assets/images/exercise/squat-f.webp') },
  },
  // 3 Front squat
  frontSquat: {
    m: { anim: require('../../../assets/images/exercise/frontSquat-m.webp') },
    f: { anim: require('../../../assets/images/exercise/frontSquat-f.webp') },
  },
  // 4 Goblet squat
  gobletSquat: {
    m: { anim: require('../../../assets/images/exercise/gobletSquat-m.webp') },
    f: { anim: require('../../../assets/images/exercise/gobletSquat-f.webp') },
  },
  // 5 Bænkpres
  bench: {
    m: { anim: require('../../../assets/images/exercise/bench-m.webp') },
    f: { anim: require('../../../assets/images/exercise/bench-f.webp') },
  },
  // 6 Skråbænkpres med håndvægte
  inclineDbPress: {
    m: { anim: require('../../../assets/images/exercise/inclineDbPress-m.webp') },
    f: { anim: require('../../../assets/images/exercise/inclineDbPress-f.webp') },
  },
  // 7 Skulderpres med vægtstang
  shoulderPress: {
    m: { anim: require('../../../assets/images/exercise/shoulderPress-m.webp') },
    f: { anim: require('../../../assets/images/exercise/shoulderPress-f.webp') },
  },
  // 8 Skulderpres med håndvægte
  dbShoulderPress: {
    m: { anim: require('../../../assets/images/exercise/dbShoulderPress-m.webp') },
    f: { anim: require('../../../assets/images/exercise/dbShoulderPress-f.webp') },
  },
  // Ekstra: dødløft med kettlebell (ikke på listen – bruges, når en plan har den)
  kbDeadlift: {
    f: { anim: require('../../../assets/images/exercise/kbDeadlift-f.webp') },
  },
  // 26 Udfald
  lunges: {
    m: { anim: require('../../../assets/images/exercise/lunges-m.webp') },
    f: { anim: require('../../../assets/images/exercise/lunges-f.webp') },
  },
};

/** Billedparret til en øvelse: kvinde til kvinder, mand til mænd – ellers det, der findes. */
export function photosFor(keys: (string | null | undefined)[], sex: string | null | undefined): ExerciseMedia | null {
  for (const key of keys) {
    const entry = key ? EXERCISE_PHOTOS[key] : undefined;
    if (!entry) continue;
    const pick = sex === 'female' ? (entry.f ?? entry.m) : (entry.m ?? entry.f);
    if (pick) return pick;
  }
  return null;
}
