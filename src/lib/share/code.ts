import { deflateSync, inflateSync } from 'fflate';

/**
 * Delekoder mellem træner og klient – uden server.
 * En kode er en tekst som "FFA1.eyJ0Ijo…", der kan sendes på WhatsApp, SMS eller mail.
 * Den indeholder data (plan eller rapport) + en kontrolsum, så en afklippet kode opdages.
 */

/** FFA2 = komprimeret (ca. 60 % kortere). FFA1-koder fra ældre versioner kan stadig læses. */
export const CODE_PREFIX = 'FFA2.';
const LEGACY_PREFIX = 'FFA1.';

export type CodeKind = 'plan' | 'report';

interface Envelope<T> {
  t: CodeKind;
  v: 1;
  d: T;
  /** Kontrolsum af d (FNV-1a), så ødelagte koder afvises. */
  c: string;
}

/* ---------- UTF-8 og base64url uden afhængigheder ---------- */

function utf8Encode(text: string): number[] {
  const out: number[] = [];
  for (const ch of text) {
    let cp = ch.codePointAt(0)!;
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else {
      cp = Math.min(cp, 0x10ffff);
      out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    }
  }
  return out;
}

function utf8Decode(bytes: number[]): string {
  let out = '';
  for (let i = 0; i < bytes.length; ) {
    const b = bytes[i];
    let cp: number;
    if (b < 0x80) (cp = b), (i += 1);
    else if (b < 0xe0) (cp = ((b & 31) << 6) | (bytes[i + 1] & 63)), (i += 2);
    else if (b < 0xf0) (cp = ((b & 15) << 12) | ((bytes[i + 1] & 63) << 6) | (bytes[i + 2] & 63)), (i += 3);
    else
      (cp = ((b & 7) << 18) | ((bytes[i + 1] & 63) << 12) | ((bytes[i + 2] & 63) << 6) | (bytes[i + 3] & 63)),
        (i += 4);
    out += String.fromCodePoint(cp);
  }
  return out;
}

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

function toBase64Url(bytes: number[]): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    if (i + 1 < bytes.length) out += B64[(n >> 6) & 63];
    if (i + 2 < bytes.length) out += B64[n & 63];
  }
  return out;
}

function fromBase64Url(text: string): number[] | null {
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const ch of text) {
    const v = B64.indexOf(ch);
    if (v < 0) return null;
    buffer = (buffer << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 255);
    }
  }
  return bytes;
}

function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(36);
}

/* ---------- Offentlige funktioner ---------- */

export function encodeShareCode<T>(kind: CodeKind, data: T): string {
  const d = JSON.stringify(data);
  const env = `{"t":${JSON.stringify(kind)},"v":1,"d":${d},"c":${JSON.stringify(checksum(d))}}`;
  return CODE_PREFIX + toBase64Url(Array.from(deflateSync(Uint8Array.from(utf8Encode(env)), { level: 9 })));
}

export type DecodeResult =
  | { ok: true; kind: CodeKind; data: unknown }
  | { ok: false; error: 'not-found' | 'broken' | 'unsupported' };

/** Finder og læser en kode – også midt i en længere besked (fx hele WhatsApp-teksten). */
export function decodeShareCode(text: string): DecodeResult {
  const match = /FFA\d+\.[A-Za-z0-9_-]+/.exec(text);
  if (!match) return { ok: false, error: 'not-found' };
  const compressed = match[0].startsWith(CODE_PREFIX);
  if (!compressed && !match[0].startsWith(LEGACY_PREFIX)) return { ok: false, error: 'unsupported' };
  const raw = fromBase64Url(match[0].slice(CODE_PREFIX.length));
  if (!raw) return { ok: false, error: 'broken' };
  try {
    const bytes = compressed ? Array.from(inflateSync(Uint8Array.from(raw))) : raw;
    const env = JSON.parse(utf8Decode(bytes)) as Envelope<unknown>;
    if (env.v !== 1 || (env.t !== 'plan' && env.t !== 'report')) return { ok: false, error: 'unsupported' };
    if (checksum(JSON.stringify(env.d)) !== env.c) return { ok: false, error: 'broken' };
    return { ok: true, kind: env.t, data: env.d };
  } catch {
    return { ok: false, error: 'broken' };
  }
}
