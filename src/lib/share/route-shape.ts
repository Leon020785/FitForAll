import type { Track } from '../gps/track';

/**
 * Turens form som en SVG-sti til del-billedet. Ingen kort, ingen koordinater:
 * kun formen, skaleret ind i en boks. Nord er op, og formen beholder sine proportioner.
 */
export function routePath(track: Track, width: number, height: number, pad = 12): string {
  const points = track.flat();
  if (points.length < 2) return '';
  const midLat = points.reduce((s, p) => s + p.lat, 0) / points.length;
  const kx = Math.cos((midLat * Math.PI) / 180);
  const xs = points.map((p) => p.lon * kx);
  const ys = points.map((p) => p.lat);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = maxX - minX || 1e-9;
  const spanY = maxY - minY || 1e-9;
  const scale = Math.min((width - 2 * pad) / spanX, (height - 2 * pad) / spanY);
  // Centrér formen i boksen.
  const offX = (width - spanX * scale) / 2;
  const offY = (height - spanY * scale) / 2;
  const fmt = (n: number) => String(Math.round(n * 10) / 10);

  return track
    .filter((seg) => seg.length > 0)
    .map((seg) =>
      seg
        .map((p, i) => {
          const x = offX + (p.lon * kx - minX) * scale;
          const y = offY + (maxY - p.lat) * scale;
          return `${i === 0 ? 'M' : 'L'}${fmt(x)} ${fmt(y)}`;
        })
        .join(' '),
    )
    .join(' ');
}

export const SHARE_FIELDS = ['route', 'distance', 'time', 'pace', 'kcal', 'date'] as const;
export type ShareField = (typeof SHARE_FIELDS)[number];

/**
 * Standardvalg: tal er med, ruten og datoen er IKKE med.
 * Ruten kan afsløre, hvor man bor, så brugeren skal selv slå den til.
 */
export const DEFAULT_SHARE_FIELDS: Record<ShareField, boolean> = {
  route: false,
  distance: true,
  time: true,
  pace: true,
  kcal: false,
  date: false,
};
