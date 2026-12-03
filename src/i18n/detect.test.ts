import { detectLanguage } from './detect';

describe('detectLanguage', () => {
  it('brugerens eget valg vinder', () => {
    expect(detectLanguage('ar', ['da'])).toBe('ar');
  });
  it('"auto" eller intet valg følger telefonen', () => {
    expect(detectLanguage('auto', ['sv', 'en'])).toBe('sv');
    expect(detectLanguage(null, ['AR'])).toBe('ar');
  });
  it('går videre til næste sprog på telefonen og falder tilbage til engelsk', () => {
    expect(detectLanguage(null, ['tr', 'da'])).toBe('da');
    expect(detectLanguage(null, ['tr', null])).toBe('en');
    expect(detectLanguage(null, [])).toBe('en');
  });
  it('norsk vises på dansk', () => {
    expect(detectLanguage(null, ['nb'])).toBe('da');
  });
});
