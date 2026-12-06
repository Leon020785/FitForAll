import { hasJpegMetadata, stripJpegMetadata } from './jpeg';

const b64 = (bytes: number[]) => btoa(String.fromCharCode(...bytes));
const seg = (marker: number, payload: number[]) => [0xff, marker, 0, payload.length + 2, ...payload];

const SOI = [0xff, 0xd8];
const APP0 = seg(0xe0, [0x4a, 0x46, 0x49, 0x46, 0]); // JFIF
const EXIF = seg(0xe1, [0x45, 0x78, 0x69, 0x66, 0, 0, 0x47, 0x50, 0x53]); // "Exif..GPS"
const COM = seg(0xfe, [0x68, 0x69]);
const DQT = seg(0xdb, [1, 2, 3]);
const SCAN = [0xff, 0xda, 0, 4, 9, 9, 0x11, 0x22, 0xff, 0xd9];

describe('stripJpegMetadata', () => {
  it('fjerner EXIF (fx GPS) og kommentarer, men beholder billedet', () => {
    const input = b64([...SOI, ...APP0, ...EXIF, ...COM, ...DQT, ...SCAN]);
    const out = stripJpegMetadata(input);
    expect(out).toBe(b64([...SOI, ...APP0, ...DQT, ...SCAN]));
    expect(hasJpegMetadata(input)).toBe(true);
    expect(hasJpegMetadata(out)).toBe(false);
  });

  it('lader et rent billede være uændret', () => {
    const clean = b64([...SOI, ...APP0, ...DQT, ...SCAN]);
    expect(stripJpegMetadata(clean)).toBe(clean);
  });

  it('rører ikke noget, der ikke er JPEG', () => {
    const png = b64([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
    expect(stripJpegMetadata(png)).toBe(png);
    expect(stripJpegMetadata('ikke base64 !!')).toBe('ikke base64 !!');
  });

  it('rører ikke et ødelagt billede', () => {
    const broken = b64([...SOI, 0xff, 0xe1, 0x40, 0x00, 1, 2]);
    expect(stripJpegMetadata(broken)).toBe(broken);
  });
});
