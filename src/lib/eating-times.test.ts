import {
  dayOffsetHours,
  describeEatingTimes,
  isShiftedDay,
  normalizeTime,
  parseEatingTimes,
  shiftTime,
  windowMinutes,
} from './eating-times';

describe('spisetider', () => {
  it('læser gemte værdier sikkert', () => {
    expect(parseEatingTimes({ mode: 'set', first: '13:00', last: '22:30' })).toEqual({ mode: 'set', first: '13:00', last: '22:30' });
    expect(parseEatingTimes({ mode: 'auto' })).toEqual({ mode: 'auto' });
    expect(parseEatingTimes({ mode: 'set', first: '25:00', last: '10:00' })).toBeUndefined();
    expect(parseEatingTimes(null)).toBeUndefined();
  });

  it('regner tidsrum og midnat', () => {
    expect(windowMinutes('07:00', '20:00')).toBe(13 * 60);
    expect(windowMinutes('16:00', '04:00')).toBe(12 * 60);
    expect(shiftTime('23:30', 30)).toBe('00:00');
    expect(shiftTime('00:00', -30)).toBe('23:30');
  });

  it('kender en forskudt dag', () => {
    expect(isShiftedDay({ mode: 'set', first: '07:00', last: '20:00' })).toBe(false);
    expect(isShiftedDay({ mode: 'set', first: '13:00', last: '21:00' })).toBe(true);
    expect(isShiftedDay({ mode: 'set', first: '16:00', last: '04:00' })).toBe(true);
    expect(isShiftedDay({ mode: 'auto' })).toBe(false);
    expect(dayOffsetHours({ mode: 'set', first: '16:00', last: '04:00' })).toBe(9);
    expect(dayOffsetHours(undefined)).toBe(0);
  });

  it('beskriver tiderne for AI’en', () => {
    const night = describeEatingTimes({ mode: 'set', first: '16:00', last: '04:00' });
    expect(night).toContain('16:00');
    expect(night).toContain('midnat');
    expect(describeEatingTimes({ mode: 'auto' })).toContain('forslag');
    expect(describeEatingTimes(undefined)).toContain('Profil');
  });

  it('forstår klokkeslæt skrevet på flere måder', () => {
    expect(normalizeTime('kl. 13')).toBe('13:00');
    expect(normalizeTime('13.30')).toBe('13:30');
    expect(normalizeTime('7:05')).toBe('07:05');
    expect(normalizeTime('ingen')).toBeNull();
  });
});
