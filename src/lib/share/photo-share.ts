import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import { pickFoodPhoto } from '../food-photo';

export type PhotoShareResult = 'shared' | 'cancelled' | 'denied' | 'unavailable';

/**
 * Klienten vælger eller tager et billede og deler det selv (fx til træneren på WhatsApp).
 * Billedet gøres mindre, og skjulte oplysninger (GPS m.m.) er fjernet, før det deles.
 * Appen gemmer det ikke: filen ligger kun i telefonens midlertidige mappe.
 */
export async function shareProgressPhoto(source: 'camera' | 'library', dialogTitle: string): Promise<PhotoShareResult> {
  if (!(await Sharing.isAvailableAsync())) return 'unavailable';
  const photo = await pickFoodPhoto(source);
  if (photo === 'denied') return 'denied';
  if (!photo) return 'cancelled';
  // Skriv den rensede udgave (uden EXIF) til en ny fil og del den.
  const file = new File(Paths.cache, `fitforall-fremskridt-${Date.now()}.jpg`);
  file.write(photo.base64, { encoding: 'base64' });
  // Filen slettes ikke straks: den modtagende app (fx WhatsApp) skal kunne læse den. Systemet rydder cache-mappen.
  await Sharing.shareAsync(file.uri, { mimeType: 'image/jpeg', UTI: 'public.jpeg', dialogTitle });
  return 'shared';
}
