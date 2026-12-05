import { parseStoredProfile, serializeProfile } from './profile-storage';

const profile = {
  values: { sex: 'female' as const, age: '50', height: '165', weight: '70' },
  activity: 'light' as const,
  diet: { diet: 'vegetarian' as const, excludedFoods: ['nødder'] },
  detailLevel: 'medium' as const,
  sports: ['swimming' as const, 'boxing' as const],
};

describe('profile-storage', () => {
  it('gemmer og læser profilen uændret', () => {
    expect(parseStoredProfile(serializeProfile(profile))).toEqual({ version: 1, ...profile });
  });

  it('giver null for tomme, ødelagte eller ukendte data', () => {
    expect(parseStoredProfile(null)).toBeNull();
    expect(parseStoredProfile('{ikke json')).toBeNull();
    expect(parseStoredProfile(JSON.stringify({ version: 2 }))).toBeNull();
  });

  it('læser ældre profiler uden sport som en tom liste', () => {
    const old = JSON.parse(serializeProfile(profile));
    delete old.sports;
    expect(parseStoredProfile(JSON.stringify(old))?.sports).toEqual([]);
  });

  it('afviser ugyldige værdier', () => {
    const bad = JSON.parse(serializeProfile(profile));
    bad.activity = 'superAktiv';
    expect(parseStoredProfile(JSON.stringify(bad))).toBeNull();
  });
});
