import { ageGroup, aiBlockedForAge, isMinor, parseAge } from './age';

describe('aldersregler', () => {
  it('inddeler i grupper', () => {
    expect(ageGroup(8)).toBe('child');
    expect(ageGroup(14)).toBe('child');
    expect(ageGroup(15)).toBe('teen');
    expect(ageGroup(17)).toBe('teen');
    expect(ageGroup(18)).toBe('adult');
    expect(ageGroup(null)).toBe('unknown');
  });
  it('spærrer AI kun for børn under 15', () => {
    expect(aiBlockedForAge(12)).toBe(true);
    expect(aiBlockedForAge(15)).toBe(false);
    expect(aiBlockedForAge(null)).toBe(false);
    expect(isMinor(17)).toBe(true);
    expect(isMinor(18)).toBe(false);
  });
  it('læser alder fra tekst', () => {
    expect(parseAge('15')).toBe(15);
    expect(parseAge('')).toBeNull();
    expect(parseAge('abc')).toBeNull();
  });
});
