import { decodeShareCode, encodeShareCode } from './code';

describe('delekoder', () => {
  it('koder og læser data – også danske og arabiske tegn og emoji', () => {
    const data = { from: 'Mads Ølgaard', note: 'Husk æg 🥚 og مرحبا', n: [1, 2.5, null] };
    const code = encodeShareCode('plan', data);
    expect(code.startsWith('FFA1.')).toBe(true);
    expect(code).toMatch(/^FFA1\.[A-Za-z0-9_-]+$/);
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

  it('siger tydeligt til, når der ingen kode er', () => {
    expect(decodeShareCode('bare tekst')).toEqual({ ok: false, error: 'not-found' });
    expect(decodeShareCode('FFA9.abc')).toEqual({ ok: false, error: 'unsupported' });
  });
});
