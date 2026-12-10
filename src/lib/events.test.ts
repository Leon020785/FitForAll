import { eventsOn, extractEventTags, isDate, isDuplicate, makeEvent, parseEventInputs, parseEvents, upcoming } from './events';

describe('aftaler i kalenderen', () => {
  it('gyldige datoer og tider', () => {
    expect(isDate('2026-12-15')).toBe(true);
    expect(isDate('2026-02-30')).toBe(false);
    expect(makeEvent({ date: '2026-12-15', time: '10:00', title: '  Cykeltur  med Ali ' }, 'a')).toEqual({
      id: 'a',
      date: '2026-12-15',
      time: '10:00',
      title: 'Cykeltur med Ali',
      from: 'me',
    });
    expect(makeEvent({ date: '2026-12-15', time: '25:00', title: 'X' }, 'a')).toEqual({ id: 'a', date: '2026-12-15', title: 'X', from: 'me' });
    expect(makeEvent({ date: 'i morgen', title: 'X' }, 'a')).toBeNull();
    expect(makeEvent({ date: '2026-12-15', title: '  ' }, 'a')).toBeNull();
  });

  it('sorteres pr. dag og kommende', () => {
    const list = [
      makeEvent({ date: '2026-12-15', time: '18:00', title: 'B' }, '1')!,
      makeEvent({ date: '2026-12-15', time: '09:00', title: 'A' }, '2')!,
      makeEvent({ date: '2026-12-01', title: 'Gammel' }, '3')!,
    ];
    expect(eventsOn(list, '2026-12-15').map((e) => e.title)).toEqual(['A', 'B']);
    expect(upcoming(list, '2026-12-10').map((e) => e.title)).toEqual(['A', 'B']);
    expect(isDuplicate(list, { date: '2026-12-15', time: '09:00', title: 'a' })).toBe(true);
  });

  it('læser gemte og delte aftaler sikkert', () => {
    expect(parseEvents('ødelagt')).toEqual([]);
    expect(parseEvents(JSON.stringify([{ id: '1', date: '2026-12-15', title: 'X', from: 'trainer' }, { id: 2 }]))).toHaveLength(1);
    expect(parseEventInputs([{ date: '2026-12-18', time: '17:00', title: 'PT' }, { date: 'x', title: 'y' }])).toEqual([
      { date: '2026-12-18', time: '17:00', title: 'PT' },
    ]);
  });

  it('coachen kan foreslå aftaler', () => {
    const r = extractEventTags('Det er noteret.\n[[event:2026-12-15|10:00|Cykeltur med Ali]]\n[[event:2026-12-20||Løb]]');
    expect(r.text).toBe('Det er noteret.');
    expect(r.events).toEqual([
      { date: '2026-12-15', time: '10:00', title: 'Cykeltur med Ali' },
      { date: '2026-12-20', title: 'Løb' },
    ]);
  });
});
