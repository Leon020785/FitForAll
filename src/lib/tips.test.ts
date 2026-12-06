import { da } from '@/i18n/strings/da';

import { foodTips, TIP_IDS, tipOfDay, trainingTips } from './tips';

describe('tips', () => {
  it('alle tips har tekst', () => {
    for (const id of TIP_IDS) expect(da.tips.items[id].text.length).toBeGreaterThan(20);
  });

  it('vælger målets og sportens tips først', () => {
    const ids = trainingTips('muscle', ['cycling', 'crossfit']);
    expect(ids.slice(0, 4)).toEqual(['muscle1', 'muscle2', 'cycling', 'crossfit']);
    expect(new Set(ids).size).toBe(ids.length);
    expect(trainingTips(null, ['strength'])[0]).toBe('strength1');
  });

  it('kost-tips følger målet', () => {
    expect(foodTips('weightloss')[0]).toBe('weightloss1');
    expect(foodTips(null)).toContain('food1');
  });

  it('dagens tip er stabilt hele dagen og skifter næste dag', () => {
    const ids = trainingTips('health', []);
    const a = tipOfDay(ids, new Date(2026, 11, 6, 8));
    expect(tipOfDay(ids, new Date(2026, 11, 6, 22))).toBe(a);
    expect(tipOfDay(ids, new Date(2026, 11, 7, 8))).toBe((a + 1) % ids.length);
  });
});
