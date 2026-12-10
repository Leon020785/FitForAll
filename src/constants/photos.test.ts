jest.mock('expo-image', () => ({}));

import { foodPhoto, sportPhoto, trainingPhoto } from './photos';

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
  it('mad-fotos skifter på tur og tåler negative tal', () => {
    expect(foodPhoto(4)).toBe(foodPhoto(0));
    expect(foodPhoto(-1)).toBe(foodPhoto(3));
  });
});
