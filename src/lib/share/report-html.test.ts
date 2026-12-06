import { da } from '@/i18n/strings/da';

import { buildReportHtml, type ReportHtmlText } from './report-html';
import type { ClientReport } from './report';

const text: ReportHtmlText = {
  ...da.pdf,
  sections: da.share.sections,
  typeNames: da.share.typeNames,
  tripKinds: da.gps.kinds,
  recordNames: da.records.names,
  goalKinds: da.goal.kinds,
  weight: da.share.weight,
  age: da.share.age,
  height: da.share.height,
};

const report: ClientReport = {
  clientId: 'a',
  name: 'Sara <script>',
  createdDate: '2026-12-06',
  days: 7,
  parts: ['activity', 'trips'],
  activity: { activeDays: 3, minutes: 140, kcal: 900, sessions: 3, byType: { strength: 60, cardio: 80 } },
  trips: { list: [{ date: '2026-12-03', kind: 'run', distanceM: 5200, movingSec: 1610, climbM: 10 }], records: [{ key: 'run5k', value: 1540, unit: 'seconds', date: '2026-12-03' }] },
};

describe('PDF-rapport', () => {
  const html = buildReportHtml(report, text, (n) => String(n));

  it('viser kun valgte dele', () => {
    expect(html).toContain(da.share.sections.overview);
    expect(html).toContain(da.share.sections.trips);
    expect(html).toContain('Hurtigste 5 km');
    expect(html).not.toContain(da.share.sections.food);
    expect(html).not.toContain(da.share.sections.body);
  });

  it('har ansvarsfraskrivelse og escaper tekst', () => {
    expect(html).toContain('ikke en medicinsk vurdering');
    expect(html).not.toContain('<script>');
    expect(html).toContain('Sara &lt;script&gt;');
  });
});
