import { asleepMinutes, clampSleep, parseSleepMin, sleepRangeHours, sleepStatus, sleepWindow, splitMinutes } from './sleep';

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

describe('søvn fra Apple Sundhed', () => {
  const h = (x: number) => x * 3600000;
  it('tæller kun søvn og fletter overlap', () => {
    expect(
      asleepMinutes([
        { start: h(0), end: h(8), value: 0 }, // i seng
        { start: h(1), end: h(4), value: 3 },
        { start: h(3), end: h(5), value: 4 }, // overlapper (Apple Watch + iPhone)
        { start: h(5), end: h(5.5), value: 2 }, // vågen
        { start: h(5.5), end: h(7), value: 5 },
      ]),
    ).toBe(5.5 * 60);
  });
  it('tom liste', () => {
    expect(asleepMinutes([])).toBe(0);
  });
  it('vindue', () => {
    const w = sleepWindow(new Date(2026, 11, 6, 9, 0));
    expect(w.start).toEqual(new Date(2026, 11, 5, 18, 0));
    expect(w.end).toEqual(new Date(2026, 11, 6, 9, 0));
    expect(sleepWindow(new Date(2026, 11, 6, 20, 0)).end).toEqual(new Date(2026, 11, 6, 14, 0));
  });
});
