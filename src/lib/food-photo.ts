import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { stripJpegMetadata } from './jpeg';

/** Et madfoto klar til at sende: lille JPEG (sparer data og AI-tokens). */
export interface FoodPhoto {
  /** Lokal sti – bruges til at vise billedet i chatten. */
  uri: string;
  base64: string;
}

export type PhotoResult = FoodPhoto | 'denied' | null;

/** Max bredde i pixels. Nok til at se retter og portioner, men et lille billede. */
const MAX_WIDTH = 1024;

/**
 * Tager et foto eller vælger et fra telefonen og gør det mindre.
 * Billedet sendes kun til brugerens egen AI – appen gemmer det ikke,
 * og skjult info som GPS-position fjernes først.
 * Giver null, hvis brugeren fortryder, og 'denied', hvis adgang blev afvist.
 */
export async function pickFoodPhoto(source: 'camera' | 'library'): Promise<PhotoResult> {
  const permission =
    source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return 'denied';

  const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', quality: 0.8, exif: false };
  const result =
    source === 'camera'
      ? await ImagePicker.launchCameraAsync(options)
      : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || result.assets.length === 0) return null;

  const asset = result.assets[0];
  let context = ImageManipulator.manipulate(asset.uri);
  if (asset.width > MAX_WIDTH) context = context.resize({ width: MAX_WIDTH });
  const image = await context.renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.6, base64: true });
  if (!saved.base64) return null;
  // Fjern skjult info (GPS-position m.m.), før billedet sendes til AI'en.
  return { uri: saved.uri, base64: stripJpegMetadata(saved.base64) };
}
