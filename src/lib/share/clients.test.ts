import { addReport, parseClients } from './clients';
import type { ClientReport } from './report';

const rep = (clientId: string, name: string, createdDate: string): ClientReport => ({ clientId, name, createdDate, days: 7, parts: ['activity'] });

describe('klienter hos træneren', () => {
  it('samler rapporter fra samme klient, nyeste først, og bruger det nyeste navn', () => {
    let list = addReport([], rep('a', 'Sara', '2026-11-29'));
    list = addReport(list, rep('b', 'Ali', '2026-12-01'));
    list = addReport(list, rep('a', 'Sara K', '2026-12-06'));
    expect(list.map((c) => c.name)).toEqual(['Sara K', 'Ali']);
    expect(list[0].reports.map((r) => r.createdDate)).toEqual(['2026-12-06', '2026-11-29']);
  });

  it('erstatter en rapport fra samme dag og periode', () => {
    const list = addReport(addReport([], rep('a', 'Sara', '2026-12-06')), rep('a', 'Sara', '2026-12-06'));
    expect(list[0].reports.length).toBe(1);
  });

  it('overlever at blive gemt og læst', () => {
    const list = addReport([], rep('a', 'Sara', '2026-12-06'));
    expect(parseClients(JSON.stringify(list))).toEqual(list);
    expect(parseClients('ødelagt')).toEqual([]);
  });
});
