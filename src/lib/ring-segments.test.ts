import { ringSegments } from './ring-segments';

describe('ringSegments', () => {
  it('fylder ringen i forhold til målet og deler efter makroer', () => {
    // 100 g protein (400) + 200 g kulh. (800) + 40 g fedt (360) = 1560 kcal af 2000.
    const segs = ringSegments({ kcal: 1560, proteinG: 100, carbsG: 200, fatG: 40 }, 2000);
    expect(segs.map((s) => s.macro)).toEqual(['protein', 'carbs', 'fat']);
    const end = segs[2].start + segs[2].length;
    expect(end).toBeGreaterThan(0.76);
    expect(end).toBeLessThanOrEqual(0.78);
    expect(segs[1].start).toBeCloseTo(400 / 2000, 5);
  });

  it('fylder hele ringen, når målet er overskredet', () => {
    const segs = ringSegments({ kcal: 2600, proteinG: 150, carbsG: 300, fatG: 80 }, 2000);
    const last = segs[segs.length - 1];
    expect(last.start + last.length).toBeGreaterThan(0.98);
  });

  it('er tom, når intet er spist, og springer tomme makroer over', () => {
    expect(ringSegments({ kcal: 0, proteinG: 0, carbsG: 0, fatG: 0 }, 2000)).toEqual([]);
    expect(ringSegments({ kcal: 400, proteinG: 0, carbsG: 100, fatG: 0 }, 2000).map((s) => s.macro)).toEqual(['carbs']);
  });
});
