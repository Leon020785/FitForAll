import { ACTIVITY_FACTORS, calculateBmr, calculateTdee, type BodyInput } from './energy';

// Testpersoner – samme tal som i produktdokumentationen og wireframes.
const woman: BodyInput = { sex: 'female', weightKg: 70, heightCm: 165, ageYears: 50 };
const man: BodyInput = { sex: 'male', weightKg: 80, heightCm: 180, ageYears: 30 };

describe('calculateBmr (Mifflin-St Jeor)', () => {
  it('beregner hvileforbrænding for en kvinde', () => {
    // 10·70 + 6,25·165 − 5·50 − 161 = 1320,25
    expect(calculateBmr(woman)).toBeCloseTo(1320.25);
  });

  it('beregner hvileforbrænding for en mand', () => {
    // 10·80 + 6,25·180 − 5·30 + 5 = 1780
    expect(calculateBmr(man)).toBeCloseTo(1780);
  });

  it('giver en mand 166 kcal mere end en kvinde med samme krop', () => {
    const sameBodyMan: BodyInput = { ...woman, sex: 'male' };
    expect(calculateBmr(sameBodyMan) - calculateBmr(woman)).toBeCloseTo(166);
  });

  it.each([
    ['vægt', { weightKg: 0 }],
    ['højde', { heightCm: -1 }],
    ['alder', { ageYears: 0 }],
  ])('afviser ugyldig %s', (_navn, forkert) => {
    expect(() => calculateBmr({ ...woman, ...forkert })).toThrow();
  });
});

describe('calculateTdee', () => {
  it('ganger hvileforbrænding med aktivitetsfaktoren', () => {
    // 1320,25 × 1,375 = 1815,34375
    expect(calculateTdee(woman, 'light')).toBeCloseTo(1815.34375);
    // 1780 × 1,55 = 2759
    expect(calculateTdee(man, 'moderate')).toBeCloseTo(2759);
  });

  it('giver højere ligevægt jo mere aktiv man er', () => {
    const levels = Object.keys(ACTIVITY_FACTORS) as (keyof typeof ACTIVITY_FACTORS)[];
    const values = levels.map((level) => calculateTdee(woman, level));
    const sorted = [...values].sort((a, b) => a - b);
    expect(values).toEqual(sorted);
  });
});

describe('energimål kun for voksne', () => {
  const { energyTarget } = jest.requireActual('./energy') as typeof import('./energy');
  it('giver null under 18', () => {
    expect(energyTarget({ sex: 'male', ageYears: 16, heightCm: 175, weightKg: 65 }, 'moderate')).toBeNull();
    expect(energyTarget({ sex: 'male', ageYears: 18, heightCm: 175, weightKg: 65 }, 'moderate')).toBeGreaterThan(0);
  });
});
