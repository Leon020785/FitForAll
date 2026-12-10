import { ar } from '@/i18n/strings/ar';
import { da } from '@/i18n/strings/da';
import { en } from '@/i18n/strings/en';
import { sv } from '@/i18n/strings/sv';

import { ADVICE, ADVICE_IDS, adviceFor } from './supplement-advice';

describe('supplement-advice', () => {
  it('under 18: ingen kreatin, koffein/pre-workout eller EAA', () => {
    const ids = adviceFor(true).map((a) => a.id);
    expect(ids).not.toContain('creatine');
    expect(ids).not.toContain('preWorkout');
    expect(ids).not.toContain('protein');
    expect(ids).toContain('vitaminD');
  });

  it('voksne ser alle råd', () => {
    expect(adviceFor(false)).toHaveLength(ADVICE.length);
  });

  it('alle råd har tekst, kilde og tilføj-navn på alle 4 sprog', () => {
    for (const s of [da, sv, en, ar]) {
      for (const id of ADVICE_IDS) {
        const a = s.supplementAdvice.items[id];
        expect(a.title.length).toBeGreaterThan(3);
        expect(a.text.length).toBeGreaterThan(30);
        expect(a.source.length).toBeGreaterThan(3);
      }
      for (const a of ADVICE.filter((x) => x.add)) {
        const item = s.supplementAdvice.items[a.id] as { addName?: string };
        expect(item.addName).toBeTruthy();
      }
    }
  });
});
