/**
 * Billeder af øvelser (startstilling og slutstilling), lavet med ChatGPT-billeder.
 * OpenAI's vilkår: brugeren ejer det, der bliver lavet (Output), og må bruge det kommercielt.
 * Findes der billeder til en bevægelse, vises de i stedet for streg-figuren.
 */
import type { ImageSourcePropType } from 'react-native';

import type { MotionId } from '@/lib/figures/poses';

export const EXERCISE_PHOTOS: Partial<Record<MotionId, readonly [ImageSourcePropType, ImageSourcePropType]>> = {
  deadlift: [require('../../../assets/images/exercise/deadlift-a.webp'), require('../../../assets/images/exercise/deadlift-b.webp')],
};
