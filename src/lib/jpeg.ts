/**
 * Fjerner skjult info (metadata) fra et JPEG-billede: EXIF (fx GPS-position,
 * telefonmodel, dato), XMP og kommentarer. Selve billedet røres ikke.
 *
 * Telefonen fjerner det normalt allerede, når vi gemmer billedet igen,
 * men vi tjekker selv for at være helt sikre, før noget sendes til AI'en.
 */

/** APP1 (EXIF/XMP), APP13 (Photoshop/IPTC) og COM (kommentar). */
const STRIP = new Set([0xe1, 0xed, 0xfe]);

function toBytes(base64: string): Uint8Array {
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}

/** Giver true, hvis billedet indeholder EXIF/XMP/kommentar-felter. */
export function hasJpegMetadata(base64: string): boolean {
  return stripJpegMetadata(base64) !== base64;
}

/**
 * Returnerer billedet uden metadata. Er det ikke et gyldigt JPEG,
 * returneres det uændret (så vi aldrig ødelægger et billede).
 */
export function stripJpegMetadata(base64: string): string {
  let bytes: Uint8Array;
  try {
    bytes = toBytes(base64);
  } catch {
    return base64;
  }
  if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return base64;

  const keep: Uint8Array[] = [bytes.subarray(0, 2)];
  let i = 2;
  let removed = false;
  while (i + 4 <= bytes.length) {
    if (bytes[i] !== 0xff) return base64; // uventet format – rør det ikke
    const marker = bytes[i + 1];
    // SOS (start of scan): resten er selve billeddata.
    if (marker === 0xda) break;
    const length = (bytes[i + 2] << 8) | bytes[i + 3];
    const end = i + 2 + length;
    if (length < 2 || end > bytes.length) return base64;
    if (STRIP.has(marker)) removed = true;
    else keep.push(bytes.subarray(i, end));
    i = end;
  }
  if (!removed) return base64;
  keep.push(bytes.subarray(i));

  const total = keep.reduce((n, part) => n + part.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const part of keep) {
    out.set(part, offset);
    offset += part.length;
  }
  return toBase64(out);
}
