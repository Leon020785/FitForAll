import type { ImageContentPosition } from 'expo-image';

/** Fotos til træningskort. Skiftes på tur, så hvert pas får sit eget billede. */
export const TRAINING_PHOTOS: { source: number; position: ImageContentPosition }[] = [
  { source: require('../../assets/images/training/styrke-kvinde.jpg'), position: { top: '28%', left: '50%' } },
  { source: require('../../assets/images/training/gym.jpg'), position: { top: '50%', left: '42%' } },
  { source: require('../../assets/images/training/styrke-mand.jpg'), position: { top: '30%', left: '50%' } },
];

export function trainingPhoto(index: number) {
  return TRAINING_PHOTOS[((index % TRAINING_PHOTOS.length) + TRAINING_PHOTOS.length) % TRAINING_PHOTOS.length];
}
