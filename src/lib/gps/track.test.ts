import {
  acceptPoint,
  decodeTrack,
  distanceM,
  encodeTrack,
  formatDuration,
  formatPace,
  metFor,
  paceSecPerKm,
  speedKmh,
  summarize,
  thin,
  type TrackPoint,
} from './track';

/** Et punkt i Hyllie-området, flyttet mod nord i meter. */
const start = { lat: 55.56, lon: 12.97 };
const north = (m: number, t: number, alt?: number): TrackPoint => ({
  lat: start.lat + m / 111_195,
  lon: start.lon,
  t,
  alt,
  acc: 5,
});

/** Løb i jævnt tempo: et punkt hvert 5. sekund, `mps` meter i sekundet. */
function run(meters: number, mps: number, t0 = 0, m0 = 0): TrackPoint[] {
  const pts: TrackPoint[] = [];
  for (let s = 0; s * mps <= meters; s += 5) pts.push(north(m0 + s * mps, t0 + s * 1000));
  return pts;
}

describe('GPS-tur', () => {
  it('måler afstand korrekt', () => {
    expect(distanceM(north(0, 0), north(1000, 0))).toBeCloseTo(1000, -1);
  });

  it('afviser unøjagtige punkter og GPS-hop', () => {
    const a = north(0, 0);
    expect(acceptPoint(a, { ...north(10, 5000), acc: 80 }, 'run')).toBe(false);
    expect(acceptPoint(a, north(500, 5000), 'run')).toBe(false); // 100 m/s
    expect(acceptPoint(a, north(15, 5000), 'run')).toBe(true);
  });

  it('ignorerer GPS-vandren, når man står stille', () => {
    const a = north(0, 0);
    expect(acceptPoint(a, north(2, 2000), 'ride')).toBe(false); // under 3 m
    expect(acceptPoint(a, { ...north(6, 2000), acc: 20 }, 'ride')).toBe(false); // under halvdelen af usikkerheden
    expect(acceptPoint(a, { ...north(12, 2000), acc: 20 }, 'ride')).toBe(true);
    // Står man stille i 10 min med små hop på 2 m, bliver det 0 m – ikke 600 m.
    let last = a;
    let meters = 0;
    for (let i = 1; i <= 300; i++) {
      const p = north(i % 2 ? 2 : 0, i * 2000);
      if (acceptPoint(last, p, 'ride')) {
        meters += distanceM(last, p);
        last = p;
      }
    }
    expect(meters).toBe(0);
  });

  it('5 km løb i 5:00/km giver 5 splits og rigtigt tempo', () => {
    const s = summarize([run(5000, 1000 / 300)], 'run');
    expect(s.distanceM).toBeGreaterThan(4950);
    expect(s.splits.length).toBe(5);
    s.splits.forEach((sp) => expect(sp.seconds).toBeGreaterThanOrEqual(298));
    expect(formatPace(paceSecPerKm(s.distanceM, s.movingSec))).toBe('5:00');
  });

  it('stillestående tid og pauser tæller ikke som bevægelse', () => {
    const first = run(1000, 3);
    const lastT = first[first.length - 1].t;
    // Står stille i 2 min (samme sted), så pause, så 1 km mere.
    const still = [north(999, lastT + 60_000), north(999, lastT + 120_000)];
    const second = run(1000, 3, lastT + 600_000, 1000);
    const s = summarize([[...first, ...still], second], 'run');
    expect(s.distanceM).toBeGreaterThan(1950);
    expect(s.movingSec).toBeLessThan(700);
  });

  it('tæller stigning, men ikke små GPS-udsving', () => {
    const pts = [north(0, 0, 10), north(20, 5000, 11), north(40, 10000, 10), north(60, 15000, 20), north(80, 20000, 30)];
    expect(summarize([pts], 'walk').climbM).toBe(20);
  });

  it('fart, tid og MET', () => {
    expect(speedKmh(20_000, 3600)).toBe(20);
    expect(formatDuration(3725)).toBe('1:02:05');
    expect(formatDuration(65)).toBe('01:05');
    expect(metFor('run', 12)).toBeGreaterThan(metFor('walk', 5));
    expect(metFor('ride', 25)).toBeGreaterThan(metFor('ride', 15));
  });

  it('gemmer og læser ruten igen', () => {
    const track = [run(500, 3), run(300, 3, 600_000, 500)];
    const back = decodeTrack(encodeTrack(track));
    expect(back.length).toBe(2);
    expect(back[0].length).toBe(track[0].length);
    expect(distanceM(back[0][3], track[0][3])).toBeLessThan(2);
    expect(decodeTrack('ødelagt')).toEqual([]);
  });

  it('tynder lange ture ud', () => {
    const big = [run(20_000, 3)];
    expect(thin(big, 300)[0].length).toBeLessThanOrEqual(301);
  });
});
