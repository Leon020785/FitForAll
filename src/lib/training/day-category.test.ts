import { dayCategory } from './day-category';

describe('dayCategory', () => {
  it('bruger skabelonens id', () => {
    expect(dayCategory({ id: 'push', name: 'Push' })).toBe('push');
    expect(dayCategory({ id: 'lower', name: 'Underkrop' })).toBe('lower');
  });

  it('læser navn og fokus på alle sprog (AI-planer)', () => {
    expect(dayCategory({ id: 'd1', name: 'Dag 1', focus: 'Bryst, skuldre og triceps' })).toBe('push');
    expect(dayCategory({ id: 'd2', name: 'Ryg og biceps' })).toBe('pull');
    expect(dayCategory({ id: 'd3', name: 'Ben' })).toBe('legs');
    expect(dayCategory({ id: 'd4', name: 'Leg day' })).toBe('legs');
    expect(dayCategory({ id: 'd5', name: 'Överkropp' })).toBe('upper');
  });

  it('giver null for helkrop og sport', () => {
    expect(dayCategory({ id: 'a', name: 'Helkrop A', focus: 'Ben, bryst og ryg' })).toBeNull();
    expect(dayCategory({ id: 'd9', name: 'Dag 2', focus: 'Ben, bryst og ryg' })).toBeNull();
    expect(dayCategory({ id: 'easy', name: 'Rolig tur' })).toBeNull();
    expect(dayCategory({ id: 'x', name: 'Benjamin-pas' })).toBeNull();
  });
});
