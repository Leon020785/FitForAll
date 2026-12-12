/**
 * GPS-tur: punkter → distance, tid i bevægelse, tempo, km-splits, stigning og kcal.
 * Ren logik uden telefon-API'er, så den kan testes.
 */

export const ACTIVITY_KINDS = ['run', 'ride', 'walk'] as const;
export type ActivityKind = (typeof ACTIVITY_KINDS)[number];

/** Ét GPS-punkt. t = millisekunder (epoch). acc = nøjagtighed i meter. */
export interface TrackPoint {
  lat: number;
  lon: number;
  t: number;
  alt?: number | null;
  acc?: number | null;
}

/** En optaget tur er delt i stykker; et nyt stykke starter efter "Pause". */
export type Track = TrackPoint[][];

/** Punkter med dårligere nøjagtighed end dette (meter) ignoreres. */
export const MAX_ACCURACY_M = 30;

/**
 * Mindste flytning (meter), før et nyt punkt tæller. GPS'en "vandrer" nogle meter, når man står stille;
 * uden denne grænse bliver de små hop lagt sammen til falske kilometer. Grænsen vokser med usikkerheden.
 */
export const MIN_STEP_M = 3;

/** Hurtigere end dette (m/s) mellem to punkter er et GPS-hop, ikke bevægelse. */
const MAX_SPEED: Record<ActivityKind, number> = { run: 12, ride: 30, walk: 5 };

/** Under denne fart (m/s) regnes man for at stå stille (auto-pause). */
const STILL_SPEED: Record<ActivityKind, number> = { run: 0.8, ride: 1.2, walk: 0.4 };

const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;

/** Afstand i meter mellem to punkter (haversine). */
export function distanceM(a: Pick<TrackPoint, 'lat' | 'lon'>, b: Pick<TrackPoint, 'lat' | 'lon'>): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Må punktet bruges? (god nøjagtighed og ikke et urealistisk hop fra forrige punkt) */
export function acceptPoint(prev: TrackPoint | undefined, p: TrackPoint, kind: ActivityKind): boolean {
  if (p.acc != null && p.acc > MAX_ACCURACY_M) return false;
  if (!prev) return true;
  const dt = (p.t - prev.t) / 1000;
  if (dt <= 0) return false;
  const d = distanceM(prev, p);
  if (d < Math.max(MIN_STEP_M, (p.acc ?? 0) * 0.5)) return false;
  return d / dt <= MAX_SPEED[kind];
}

export interface Split {
  /** Km-nummer (1, 2, 3 …). Sidste split kan være en del-km. */
  km: number;
  /** Længde i meter (1000, eller mindre for den sidste). */
  meters: number;
  /** Tid i sekunder for denne km (kun tid i bevægelse). */
  seconds: number;
}

export interface TrackSummary {
  distanceM: number;
  /** Tid i bevægelse (sekunder) – stillestående tid tæller ikke. */
  movingSec: number;
  /** Samlet tid fra start til slut minus pauser (sekunder). */
  elapsedSec: number;
  /** Højdemeter op (glattet, så GPS-støj ikke tæller). */
  climbM: number;
  splits: Split[];
}

/** Opsummerer en tur. */
export function summarize(track: Track, kind: ActivityKind): TrackSummary {
  let distance = 0;
  let moving = 0;
  let elapsed = 0;
  let climb = 0;
  const splits: Split[] = [];
  let splitM = 0;
  let splitS = 0;

  for (const seg of track) {
    if (seg.length === 0) continue;
    elapsed += (seg[seg.length - 1].t - seg[0].t) / 1000;
    let lastAlt: number | null = null;
    for (let i = 1; i < seg.length; i++) {
      const a = seg[i - 1];
      const b = seg[i];
      const d = distanceM(a, b);
      const dt = (b.t - a.t) / 1000;
      if (dt <= 0) continue;
      const isMoving = d / dt >= STILL_SPEED[kind];
      if (!isMoving) continue;
      distance += d;
      moving += dt;
      // Fordel stykket over km-grænser, så hver km får sin rette tid.
      let left = d;
      let leftS = dt;
      while (splitM + left >= 1000) {
        const need = 1000 - splitM;
        const needS = leftS * (need / left);
        splits.push({ km: splits.length + 1, meters: 1000, seconds: Math.round(splitS + needS) });
        left -= need;
        leftS -= needS;
        splitM = 0;
        splitS = 0;
      }
      splitM += left;
      splitS += leftS;
    }
    // Stigning: tæl kun ændringer over 3 m for at undgå GPS-støj.
    for (const p of seg) {
      if (p.alt == null) continue;
      if (lastAlt === null) lastAlt = p.alt;
      else if (p.alt - lastAlt >= 3) {
        climb += p.alt - lastAlt;
        lastAlt = p.alt;
      } else if (lastAlt - p.alt >= 3) lastAlt = p.alt;
    }
  }
  if (splitM >= 50) splits.push({ km: splits.length + 1, meters: Math.round(splitM), seconds: Math.round(splitS) });

  return {
    distanceM: Math.round(distance),
    movingSec: Math.round(moving),
    elapsedSec: Math.round(elapsed),
    climbM: Math.round(climb),
    splits,
  };
}

/** Tempo i sekunder pr. km (løb/gang). null hvis for kort. */
export function paceSecPerKm(distanceM: number, seconds: number): number | null {
  if (distanceM < 50 || seconds <= 0) return null;
  return seconds / (distanceM / 1000);
}

/** Fart i km/t (cykling). */
export function speedKmh(distanceM: number, seconds: number): number {
  return seconds > 0 ? distanceM / 1000 / (seconds / 3600) : 0;
}

/** "5:23" (min:sek) – til tempo pr. km. */
export function formatPace(secPerKm: number | null): string {
  if (secPerKm === null || !Number.isFinite(secPerKm)) return '–:––';
  const total = Math.round(secPerKm);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

/** "1:02:05" eller "12:05". */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}

/**
 * MET ud fra aktivitet og gennemsnitsfart (skøn fra Compendium of Physical Activities):
 * hurtigere = højere forbrænding.
 */
export function metFor(kind: ActivityKind, kmh: number): number {
  if (kind === 'walk') return kmh < 4 ? 3 : kmh < 5.5 ? 3.8 : kmh < 6.5 ? 5 : 6.5;
  if (kind === 'ride') return kmh < 16 ? 4 : kmh < 19 ? 6.8 : kmh < 22 ? 8 : kmh < 26 ? 10 : 12;
  // Løb
  return kmh < 8 ? 7 : kmh < 9.5 ? 8.5 : kmh < 11 ? 9.8 : kmh < 12.5 ? 11 : kmh < 14 ? 11.8 : 12.8;
}

/** Gør ruten lettere at gemme og tegne: behold højst ~maxPoints punkter pr. tur. */
export function thin(track: Track, maxPoints = 600): Track {
  const total = track.reduce((n, s) => n + s.length, 0);
  if (total <= maxPoints) return track;
  const step = Math.ceil(total / maxPoints);
  return track.map((seg) => seg.filter((_, i) => i % step === 0 || i === seg.length - 1));
}

/** Kompakt gemt form: [lat, lon, sekunder fra start, højde] med 5 decimaler (~1 m). */
export function encodeTrack(track: Track): string {
  const t0 = track.find((s) => s.length > 0)?.[0]?.t ?? 0;
  return JSON.stringify({
    t0,
    s: track.map((seg) =>
      seg.map((p) => [
        Math.round(p.lat * 1e5) / 1e5,
        Math.round(p.lon * 1e5) / 1e5,
        Math.round((p.t - t0) / 1000),
        p.alt == null ? null : Math.round(p.alt),
      ]),
    ),
  });
}

export function decodeTrack(raw: string | null): Track {
  if (!raw) return [];
  try {
    const o = JSON.parse(raw) as { t0: number; s: [number, number, number, number | null][][] };
    if (!Array.isArray(o.s)) return [];
    return o.s.map((seg) =>
      seg
        .filter((p) => Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number')
        .map(([lat, lon, s, alt]) => ({ lat, lon, t: o.t0 + s * 1000, alt })),
    );
  } catch {
    return [];
  }
}
