import { versionLabel } from './app-version';

describe('versionLabel', () => {
  it('viser kun versionen, når appen kører den indbyggede kode', () => {
    expect(versionLabel('1.0.0', 'abc', true)).toBe('1.0.0');
    expect(versionLabel('1.0.0', null, false)).toBe('1.0.0');
  });
  it('viser de første 8 tegn af opdateringens id', () => {
    expect(versionLabel('1.0.0', '01a252ae-1089-7f30-8b53-5788a59f5424', false)).toBe('1.0.0 · 01a252ae');
  });
  it('tåler manglende version', () => {
    expect(versionLabel(undefined, null, true)).toBe('?');
  });
});
