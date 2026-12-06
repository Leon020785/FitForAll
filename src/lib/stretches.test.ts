import { cardioOrder, CARDIO_STRETCHES, FULL_BODY, holdSeconds, parseStretchIds, stretchesFor } from './stretches';

describe('stretchesFor', () => {
  it('vælger til de trænede muskler', () => {
    const list = stretchesFor(['chest', 'triceps', 'shoulders']);
    expect(list.slice(0, 3)).toEqual(expect.arrayContaining(['chest', 'triceps', 'shoulders']));
    expect(list.length).toBeLessThanOrEqual(6);
  });
  it('intet kendt: hele kroppen, eller ben efter cardio', () => {
    expect(stretchesFor([])).toEqual(FULL_BODY);
    expect(stretchesFor([], true)).toEqual(CARDIO_STRETCHES);
  });
  it('fylder op til mindst 3', () => {
    expect(stretchesFor(['calves']).length).toBeGreaterThanOrEqual(3);
  });
  it('lægger ben til efter cardio', () => {
    expect(stretchesFor(['chest'], true)).toContain('calves');
  });
});

describe('holdSeconds', () => {
  it('længere for ældre', () => {
    expect(holdSeconds(30)).toBe(30);
    expect(holdSeconds(70)).toBe(45);
    expect(holdSeconds(null)).toBe(30);
  });
});

describe('parseStretchIds', () => {
  it('kun gyldige', () => {
    expect(parseStretchIds('chest,hack,calves')).toEqual(['chest', 'calves']);
    expect(parseStretchIds(undefined)).toEqual([]);
  });
});

describe('cardioOrder', () => {
  it('efter mål og sport', () => {
    expect(cardioOrder('muscle', ['running'])).toBe('strengthFirst');
    expect(cardioOrder('fitness', ['running'])).toBe('cardioFirst');
    expect(cardioOrder('health', [])).toBe('either');
  });
});
