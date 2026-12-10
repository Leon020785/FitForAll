import { muscleGroup } from './muscle-group';

describe('muscleGroup', () => {
  it('bruger bibliotekets muskler', () => {
    expect(muscleGroup({ name: 'Bænkpres' }, { primary: ['chest'] })).toBe('chest');
    expect(muscleGroup({ name: 'Lat pulldown' }, { primary: ['lats'] })).toBe('back');
  });

  it('kender navne uden bibliotek', () => {
    const cases: [string, string][] = [
      ['Squat', 'legs'],
      ['Dødløft', 'legs'],
      ['Biceps curl', 'arms'],
      ['Skulderpres', 'shoulders'],
      ['Planke', 'core'],
      ['Rolig løbetur', 'cardio'],
      ['Spil på banen (padel)', 'sport'],
      ['Hoftebøjer-stræk', 'mobility'],
      ['Roning med stang', 'back'],
      ['Front squat', 'legs'],
      ['Kettlebell swing', 'legs'],
    ];
    expect(cases.filter(([n, g]) => muscleGroup({ name: n }) !== g).map(([n]) => n)).toEqual([]);
  });

  it('giver sport og kondition forrang', () => {
    expect(muscleGroup({ name: 'Interval: fast run' }, { primary: ['quadriceps'] })).toBe('cardio');
  });
});
