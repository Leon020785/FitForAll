import { dayOfYear, pickMotivation } from './motivation';

const base = { hour: 13, streak: 0, trainedToday: false, dayOfYear: 10, morningCount: 3, generalCount: 4 };

describe('pickMotivation', () => {
  it('træning i dag vinder', () => {
    expect(pickMotivation({ ...base, trainedToday: true, streak: 5 })).toEqual({ kind: 'trained' });
  });
  it('dage i træk fra 2', () => {
    expect(pickMotivation({ ...base, streak: 2 })).toEqual({ kind: 'streak', days: 2 });
    expect(pickMotivation({ ...base, streak: 1 }).kind).toBe('general');
  });
  it('morgen-besked før kl. 10, ellers skifter den hver dag', () => {
    expect(pickMotivation({ ...base, hour: 7 })).toEqual({ kind: 'morning', index: 1 });
    expect(pickMotivation({ ...base, dayOfYear: 11 })).toEqual({ kind: 'general', index: 3 });
  });
  it('dayOfYear', () => {
    expect(dayOfYear(new Date(2026, 0, 1))).toBe(1);
  });
});
