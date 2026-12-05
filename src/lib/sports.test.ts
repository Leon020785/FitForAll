import { parseSports, sportsPromptLines, toggleSport } from './sports';

describe('sport', () => {
  it('læser kun kendte sportsgrene uden dubletter', () => {
    expect(parseSports(['swimming', 'chess', 'swimming', 'boxing'])).toEqual(['swimming', 'boxing']);
    expect(parseSports('swimming')).toEqual([]);
    expect(parseSports(undefined)).toEqual([]);
  });

  it('tillader højst 3 sportsgrene', () => {
    expect(parseSports(['running', 'cycling', 'swimming', 'boxing'])).toEqual(['running', 'cycling', 'swimming']);
    expect(toggleSport(['running', 'cycling', 'swimming'], 'boxing')).toEqual(['running', 'cycling', 'swimming']);
  });

  it('tilføjer og fjerner en sport', () => {
    expect(toggleSport([], 'boxing')).toEqual(['boxing']);
    expect(toggleSport(['boxing', 'yoga'], 'boxing')).toEqual(['yoga']);
  });

  it('fortæller coachen om sporten', () => {
    expect(sportsPromptLines([])).toEqual([]);
    const lines = sportsPromptLines(['swimming']);
    expect(lines[0]).toContain('swimming');
    expect(lines[1]).toContain('Svømning');
  });
});
