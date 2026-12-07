import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';

import { stripJpegMetadata } from './jpeg';

/**
 * Profilbillede: brugeren beskærer selv til et kvadrat. Billedet gøres lille og renses for skjult info
 * (GPS-position m.m.). Det gemmes kun i appens egen mappe og sendes aldrig nogen steder hen.
 * Giver base64-JPEG, null ved fortryd og 'denied', hvis adgang blev afvist.
 */
export async function pickAvatarPhoto(source: 'camera' | 'library'): Promise<string | 'denied' | null> {
  const permission =
    source === 'camera' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) return 'denied';
  const options: ImagePicker.ImagePickerOptions = { mediaTypes: 'images', allowsEditing: true, aspect: [1, 1], quality: 0.8, exif: false };
  const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
  if (result.canceled || result.assets.length === 0) return null;
  const image = await ImageManipulator.manipulate(result.assets[0].uri).resize({ width: 400 }).renderAsync();
  const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.7, base64: true });
  return saved.base64 ? stripJpegMetadata(saved.base64) : null;
}
