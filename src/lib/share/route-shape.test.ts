import { DEFAULT_SHARE_FIELDS, routePath } from './route-shape';

const p = (lat: number, lon: number) => ({ lat, lon, t: 0 });

describe('routePath', () => {
  it('giver tom sti for for få punkter', () => {
    expect(routePath([], 100, 100)).toBe('');
    expect(routePath([[p(55, 12)]], 100, 100)).toBe('');
  });

  it('holder formen inde i boksen og nord op', () => {
    const d = routePath([[p(55.0, 12.0), p(55.01, 12.0), p(55.01, 12.02)]], 200, 100, 10);
    const nums = d.replace(/[ML]/g, ' ').trim().split(/\s+/).map(Number);
    const xs = nums.filter((_, i) => i % 2 === 0);
    const ys = nums.filter((_, i) => i % 2 === 1);
    for (const x of xs) expect(x >= 10 && x <= 190).toBe(true);
    for (const y of ys) expect(y >= 10 && y <= 90).toBe(true);
    // Første punkt er sydligst → størst y.
    expect(ys[0]).toBeGreaterThan(ys[1]);
    expect(d.startsWith('M')).toBe(true);
  });

  it('tegner pauser som separate stykker', () => {
    const d = routePath([[p(55, 12), p(55.01, 12)], [p(55.02, 12), p(55.03, 12)]], 100, 100);
    expect(d.match(/M/g)).toHaveLength(2);
  });
});

describe('DEFAULT_SHARE_FIELDS', () => {
  it('deler ikke ruten eller datoen som standard', () => {
    expect(DEFAULT_SHARE_FIELDS.route).toBe(false);
    expect(DEFAULT_SHARE_FIELDS.date).toBe(false);
  });
});
