/**
 * Billeder af øvelser (startstilling og slutstilling), lavet med ChatGPT-billeder.
 * OpenAI's vilkår: brugeren ejer det, der bliver lavet (Output), og må bruge det kommercielt.
 * Findes der billeder til en bevægelse, vises de i stedet for streg-figuren.
 */
import type { ImageSourcePropType } from 'react-native';


type Pair = readonly [ImageSourcePropType, ImageSourcePropType];

/**
 * Nøglen er skabelonøvelsens id (fx "frontSquat") eller en bevægelse (fx "squat") som reserve.
 * m = mand, f = kvinde. Numrene i kommentarerne følger dokumentet "FitForAll – billedprompts til øvelser".
 */
export const EXERCISE_PHOTOS: Record<string, { m?: Pair; f?: Pair }> = {
  // 1 Dødløft
  deadlift: {
    m: [require('../../../assets/images/exercise/deadlift-a.webp'), require('../../../assets/images/exercise/deadlift-b.webp')],
  },
};

/** Billedparret til en øvelse: kvinde til kvinder, mand til mænd – ellers det, der findes. */
export function photosFor(keys: (string | null | undefined)[], sex: string | null | undefined): Pair | null {
  for (const key of keys) {
    const entry = key ? EXERCISE_PHOTOS[key] : undefined;
    if (!entry) continue;
    const pick = sex === 'female' ? (entry.f ?? entry.m) : (entry.m ?? entry.f);
    if (pick) return pick;
  }
  return null;
}
