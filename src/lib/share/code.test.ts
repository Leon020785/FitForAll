import { decodeShareCode, encodeShareCode } from './code';

describe('delekoder', () => {
  it('koder og læser data – også danske og arabiske tegn og emoji', () => {
    const data = { from: 'Mads Ølgaard', note: 'Husk æg 🥚 og مرحبا', n: [1, 2.5, null] };
    const code = encodeShareCode('plan', data);
    expect(code.startsWith('FFA2.')).toBe(true);
    expect(code).toMatch(/^FFA2\.[A-Za-z0-9_-]+$/);
    expect(decodeShareCode(code)).toEqual({ ok: true, kind: 'plan', data });
  });

  it('finder koden midt i en besked', () => {
    const code = encodeShareCode('report', { a: 1 });
    const msg = `Hej coach! Her er min uge:\n\n${code}\n\nMvh Sara`;
    expect(decodeShareCode(msg)).toMatchObject({ ok: true, kind: 'report' });
  });

  it('opdager en afklippet eller ændret kode', () => {
    const code = encodeShareCode('plan', { name: 'Overkrop/underkrop', days: [1, 2, 3, 4] });
    expect(decodeShareCode(code.slice(0, -6))).toMatchObject({ ok: false });
    const changed = code.slice(0, 20) + (code[20] === 'A' ? 'B' : 'A') + code.slice(21);
    expect(decodeShareCode(changed)).toMatchObject({ ok: false });
  });

  it('kan stadig læse gamle FFA1-koder (uden komprimering)', () => {
    const fnv = (text: string) => {
      let h = 0x811c9dc5;
      for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193) >>> 0;
      return h.toString(36);
    };
    const d = JSON.stringify({ from: 'Mads' });
    const env = `{"t":"plan","v":1,"d":${d},"c":"${fnv(d)}"}`;
    const legacy = 'FFA1.' + btoa(env).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(decodeShareCode(legacy)).toEqual({ ok: true, kind: 'plan', data: { from: 'Mads' } });
  });

  it('er kortere end før', () => {
    const data = { days: Array.from({ length: 4 }, (_, i) => ({ name: `Dag ${i}`, exercises: Array(6).fill({ name: 'Bænkpres', sets: 4, reps: '6–8', restSec: 120 }) })) };
    expect(encodeShareCode('plan', data).length).toBeLessThan(JSON.stringify(data).length * 0.6);
  });

  it('siger tydeligt til, når der ingen kode er', () => {
    expect(decodeShareCode('bare tekst')).toEqual({ ok: false, error: 'not-found' });
    expect(decodeShareCode('FFA9.abc')).toEqual({ ok: false, error: 'unsupported' });
  });
});
