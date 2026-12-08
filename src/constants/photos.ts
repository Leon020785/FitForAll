import type { ImageContentPosition } from 'expo-image';

import type { Sport } from '@/lib/sports';

/**
 * Fotos i appen. Alle er fra Unsplash under Unsplash-licensen (gratis, også kommercielt).
 * Fotografer: assets/images/{training,sport,food,onboarding}/CREDITS.md
 */
export type Photo = { source: number; position: ImageContentPosition };

const center: ImageContentPosition = { top: '50%', left: '50%' };

/** Styrketræning. Skiftes på tur, så hvert pas får sit eget billede. */
export const TRAINING_PHOTOS: Photo[] = [
  { source: require('../../assets/images/training/styrke-kvinde.jpg'), position: { top: '28%', left: '50%' } },
  { source: require('../../assets/images/training/gym.jpg'), position: { top: '50%', left: '42%' } },
  { source: require('../../assets/images/training/styrke-mand.jpg'), position: { top: '30%', left: '50%' } },
];

const SPORT_PHOTOS: Partial<Record<Sport, Photo>> = {
  running: { source: require('../../assets/images/onboarding/loeb.jpg'), position: { top: '25%', left: '50%' } },
  cycling: { source: require('../../assets/images/sport/cykling.jpg'), position: { top: '40%', left: '60%' } },
  swimming: { source: require('../../assets/images/sport/svoemning.jpg'), position: center },
  boxing: { source: require('../../assets/images/sport/boksning.jpg'), position: { top: '40%', left: '50%' } },
  football: { source: require('../../assets/images/sport/fodbold.jpg'), position: { top: '60%', left: '45%' } },
  yoga: { source: require('../../assets/images/sport/yoga.jpg'), position: { top: '45%', left: '50%' } },
  walking: { source: require('../../assets/images/sport/aeldre-gaatur.jpg'), position: { top: '45%', left: '50%' } },
  crossfit: { source: require('../../assets/images/sport/crossfit.jpg'), position: center },
};

/** Roligt foto til brugere på 60 år eller ældre (gåtur), i stedet for hård gym-træning. */
const CALM_PHOTO = SPORT_PHOTOS.walking!;
export const SENIOR_AGE = 60;

const wrap = <T,>(list: T[], index: number) => list[((index % list.length) + list.length) % list.length];

export function trainingPhoto(index: number): Photo {
  return wrap(TRAINING_PHOTOS, index);
}

/**
 * Foto efter brugerens sport og alder. Styrke (eller ingen sport) skifter mellem gym-fotos.
 * 60+: rolige fotos til styrke, gang og CrossFit; yoga, svømning og cykling beholder deres eget.
 */
export function sportPhoto(sport: Sport | undefined, ageYears: number | null, index = 0): Photo {
  const senior = ageYears !== null && ageYears >= SENIOR_AGE;
  if (senior && (!sport || sport === 'strength' || sport === 'walking' || sport === 'crossfit' || sport === 'boxing')) {
    return CALM_PHOTO;
  }
  return (sport && SPORT_PHOTOS[sport]) || trainingPhoto(index);
}

/** Sund mad til Kost. Skiftes på tur efter måltid. */
export const FOOD_PHOTOS: Photo[] = [
  { source: require('../../assets/images/food/mad-laks-bowl.jpg'), position: center },
  { source: require('../../assets/images/food/mad-bowls.jpg'), position: center },
  { source: require('../../assets/images/food/mad-salat-laks.jpg'), position: center },
  { source: require('../../assets/images/onboarding/mad.jpg'), position: { top: '55%', left: '50%' } },
];

export function foodPhoto(index: number): Photo {
  return wrap(FOOD_PHOTOS, index);
}
