import { parseNumber, validateProfile, type ProfileFormValues } from './profile-validation';

const valid: ProfileFormValues = { sex: 'female', age: '50', height: '165', weight: '70' };

describe('parseNumber', () => {
  it('læser heltal og dansk decimalkomma', () => {
    expect(parseNumber('70')).toBe(70);
    expect(parseNumber('70,5')).toBe(70.5);
    expect(parseNumber(' 165 ')).toBe(165);
  });
  it('giver null for tom eller ugyldig tekst', () => {
    expect(parseNumber('')).toBeNull();
    expect(parseNumber('abc')).toBeNull();
  });
});

describe('validateProfile', () => {
  it('godkender en gyldig profil', () => {
    const result = validateProfile(valid);
    expect(result).toEqual({
      ok: true,
      body: { sex: 'female', ageYears: 50, heightCm: 165, weightKg: 70 },
    });
  });

  it('kræver køn', () => {
    const result = validateProfile({ ...valid, sex: null });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.errors.sex).toBe('required');
  });

  it('giver den rigtige fejltype pr. felt', () => {
    const result = validateProfile({ sex: 'male', age: '', height: 'x', weight: '500' });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errors).toEqual({ age: 'required', height: 'notNumber', weight: 'outOfRange' });
    }
  });

  it('tillader børn fra 6 år, men ikke yngre', () => {
    expect(validateProfile({ ...valid, age: '16' }).ok).toBe(true);
    expect(validateProfile({ ...valid, age: '6', weight: '20', height: '115' }).ok).toBe(true);
    expect(validateProfile({ ...valid, age: '5' }).ok).toBe(false);
  });
});
