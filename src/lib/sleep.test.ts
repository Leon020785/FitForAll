import { clampSleep, parseSleepMin, sleepRangeHours, sleepStatus, splitMinutes } from './sleep';

describe('søvn', () => {
  it('anbefaling efter alder', () => {
    expect(sleepRangeHours(8)).toEqual([9, 12]);
    expect(sleepRangeHours(15)).toEqual([8, 10]);
    expect(sleepRangeHours(30)).toEqual([7, 9]);
    expect(sleepRangeHours(null)).toEqual([7, 9]);
  });
  it('status', () => {
    expect(sleepStatus(6 * 60, [7, 9])).toBe('low');
    expect(sleepStatus(8 * 60, [7, 9])).toBe('ok');
    expect(sleepStatus(10 * 60, [7, 9])).toBe('high');
  });
  it('læser gemte data', () => {
    expect(parseSleepMin(null)).toBeNull();
    expect(parseSleepMin('abc')).toBeNull();
    expect(parseSleepMin('452')).toBe(450);
    expect(parseSleepMin('5000')).toBe(960);
  });
  it('runder og deler', () => {
    expect(clampSleep(-30)).toBe(0);
    expect(splitMinutes(450)).toEqual({ h: 7, m: 30 });
  });
});
