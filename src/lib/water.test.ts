import { addWater, DEFAULT_WATER_GOAL_ML, formatLiters, parseWaterMl, waterGoalMl, waterMood } from './water';

describe('waterGoalMl (EFSA drikkevæske)', () => {
  it('voksne', () => {
    expect(waterGoalMl({ sex: 'male', ageYears: 30 })).toBe(2000);
    expect(waterGoalMl({ sex: 'female', ageYears: 30 })).toBe(1600);
  });
  it('børn', () => {
    expect(waterGoalMl({ sex: 'female', ageYears: 6 })).toBe(1200);
    expect(waterGoalMl({ sex: 'male', ageYears: 11 })).toBe(1600);
    expect(waterGoalMl({ sex: 'female', ageYears: 11 })).toBe(1500);
    expect(waterGoalMl({ sex: 'male', ageYears: 14 })).toBe(2000);
  });
  it('uden profil', () => {
    expect(waterGoalMl(null)).toBe(DEFAULT_WATER_GOAL_ML);
  });
});

describe('vand-tal', () => {
  it('tåler ugyldige data', () => {
    expect(parseWaterMl(null)).toBe(0);
    expect(parseWaterMl('abc')).toBe(0);
    expect(parseWaterMl('-5')).toBe(0);
    expect(parseWaterMl('750')).toBe(750);
  });
  it('går aldrig under 0', () => {
    expect(addWater(100, -250)).toBe(0);
    expect(addWater(250, 250)).toBe(500);
  });
  it('viser liter', () => {
    expect(formatLiters(1250, 'da-DK')).toBe('1,3');
    expect(formatLiters(2000, 'en-US')).toBe('2.0');
  });
});

describe('waterMood', () => {
  it('går fra tør til glad', () => {
    expect(waterMood(0)).toBe('dry');
    expect(waterMood(0.24)).toBe('dry');
    expect(waterMood(0.25)).toBe('low');
    expect(waterMood(0.6)).toBe('good');
    expect(waterMood(1)).toBe('full');
    expect(waterMood(1.4)).toBe('full');
  });
});
