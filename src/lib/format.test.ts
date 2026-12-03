import { formatNumber, roundKcal } from './format';

describe('roundKcal', () => {
  it('runder til nærmeste 5', () => {
    expect(roundKcal(1815.34375)).toBe(1815);
    expect(roundKcal(1320.25)).toBe(1320);
    expect(roundKcal(2758)).toBe(2760);
  });
});

describe('formatNumber', () => {
  it('bruger dansk tusindtalsseparator og decimalkomma', () => {
    expect(formatNumber(1815)).toBe('1.815');
    expect(formatNumber(1.375)).toBe('1,375');
  });
});
