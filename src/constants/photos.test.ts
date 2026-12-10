jest.mock('expo-image', () => ({}));

import { SPORTS } from '@/lib/sports';

import { FOOD_PHOTOS, foodPhoto, gpsPhotos, sportPhoto, sportsPhotos, trainingPhoto } from './photos';

const TRAINING_PHOTOS_SET = new Set([0, 1, 2].map((i) => trainingPhoto(i)));

describe('photos', () => {
  it('giver hver sport sit eget foto', () => {
    expect(sportPhoto('swimming', 30)).not.toBe(sportPhoto('cycling', 30));
  });
  it('styrke skifter mellem gym-fotos', () => {
    expect(sportPhoto('strength', 30, 1)).toBe(trainingPhoto(1));
    expect(sportPhoto(undefined, null, 2)).toBe(trainingPhoto(2));
  });
  it('60+ får et roligt foto i stedet for hård træning', () => {
    expect(sportPhoto('strength', 65)).toBe(sportPhoto('walking', 30));
    expect(sportPhoto('yoga', 65)).toBe(sportPhoto('yoga', 30));
  });
  it('alle sportsgrene undtagen styrke har deres eget foto, og ingen deler foto', () => {
    const own = SPORTS.filter((s) => s !== 'strength').map((s) => sportPhoto(s, 30));
    expect(new Set(own).size).toBe(own.length);
    for (const p of own) expect(TRAINING_PHOTOS_SET.has(p)).toBe(false);
  });
  it('viser et foto for hver valgt sport (fx både gym og løb)', () => {
    const list = sportsPhotos(['strength', 'running', 'tennis'], 30);
    expect(list.map((x) => x.sport)).toEqual(['strength', 'running', 'tennis']);
    expect(list[1].photo).toBe(sportPhoto('running', 30));
    expect(sportsPhotos([], 30)).toHaveLength(1);
  });
  it('mad-fotos skifter på tur og tåler negative tal', () => {
    const n = FOOD_PHOTOS.length;
    expect(foodPhoto(n)).toBe(foodPhoto(0));
    expect(foodPhoto(-1)).toBe(foodPhoto(n - 1));
  });
  it('GPS-fotos følger køn, og uden køn vises både kvinde og mand', () => {
    expect(gpsPhotos('run', 'female')).toHaveLength(1);
    expect(gpsPhotos('ride', 'male')).toHaveLength(1);
    expect(gpsPhotos('walk', null)).toHaveLength(2);
    expect(gpsPhotos('run', 'female')[0]).not.toBe(gpsPhotos('run', 'male')[0]);
  });
});
