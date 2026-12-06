import { addHistoryItem, parseHistory } from './history';

describe('historik over det, der er delt', () => {
  it('nyeste først, højst 50, og overlever gem/læs', () => {
    let list = addHistoryItem([], { kind: 'report', date: '2026-12-01', time: '08:00', days: 7, parts: ['training'] });
    list = addHistoryItem(list, { kind: 'photo', date: '2026-12-06', time: '09:00' });
    expect(list.map((h) => h.kind)).toEqual(['photo', 'report']);
    for (let i = 0; i < 60; i++) list = addHistoryItem(list, { kind: 'message', date: '2026-12-06', time: '10:00', channel: 'sms' });
    expect(list.length).toBe(50);
    expect(parseHistory(JSON.stringify(list))).toEqual(list);
  });

  it('smider ugyldige linjer væk', () => {
    expect(parseHistory(JSON.stringify([{ id: 'x', kind: 'hack', date: '2026-12-06' }, { kind: 'photo' }]))).toEqual([]);
    expect(parseHistory('ødelagt')).toEqual([]);
  });
});
