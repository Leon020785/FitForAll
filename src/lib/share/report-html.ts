/**
 * PDF-rapport som HTML (printes til PDF på telefonen). Kan læses af alle – også uden appen,
 * fx en læge eller fysioterapeut. Indeholder kun det, brugeren har valgt.
 */
import { formatDuration, formatPace, paceSecPerKm } from '../gps/track';
import type { ClientReport } from './report';

/** De tekster, rapporten skal bruge (fra i18n), så funktionen kan testes uden appen. */
export interface ReportHtmlText {
  title: string;
  period: (name: string, days: number, date: string) => string;
  disclaimer: string;
  date: string;
  activity: string;
  minutes: string;
  kcal: string;
  distance: string;
  time: string;
  pace: string;
  type: string;
  protein: string;
  exercises: string;
  sections: { overview: string; training: string; trips: string; records: string; body: string; food: string; goal: string; bySport: string };
  typeNames: Record<string, string>;
  tripKinds: Record<string, string>;
  recordNames: Record<string, string>;
  goalKinds: Record<string, string>;
  weight: string;
  age: string;
  height: string;
  activeDays: string;
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function buildReportHtml(r: ClientReport, t: ReportHtmlText, num: (n: number) => string): string {
  const km = (m: number) => `${num(Math.round(m / 100) / 10)} km`;
  const table = (head: string[], rows: string[][]) =>
    `<table><thead><tr>${head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows
      .map((row) => `<tr>${row.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`)
      .join('')}</tbody></table>`;
  const parts: string[] = [];

  if (r.activity) {
    const a = r.activity;
    parts.push(
      `<h2>${esc(t.sections.overview)}</h2><p class="big">${a.sessions} × · ${num(a.minutes)} ${esc(t.minutes.toLowerCase())} · ${num(Math.round(a.kcal))} ${esc(t.kcal)}</p>` +
        `<p>${esc(t.activeDays)}: ${a.activeDays}/${r.days}</p>` +
        table([t.type, t.minutes], Object.entries(a.byType).map(([k, v]) => [t.typeNames[k] ?? k, num(v)])),
    );
  }
  if (r.goal) {
    parts.push(`<h2>${esc(t.sections.goal)}</h2><p>${esc(t.goalKinds[r.goal.kind] ?? r.goal.kind)}: ${num(r.goal.done)} / ${num(r.goal.target)}</p>`);
  }
  if (r.training) {
    parts.push(
      `<h2>${esc(t.sections.training)}</h2>` +
        (r.training.planName ? `<p>${esc(r.training.planName)}</p>` : '') +
        table(
          [t.date, t.activity, t.minutes, t.kcal, t.exercises],
          r.training.workouts.map((w) => [
            w.date,
            w.name,
            num(w.minutes),
            w.kcal ? num(w.kcal) : '–',
            (w.exercises ?? []).map((e) => `${e.name}: ${e.sets.map(([reps, kg]) => `${reps}×${num(kg)}`).join(', ')}`).join('; '),
          ]),
        ),
    );
  }
  if (r.trips) {
    parts.push(
      `<h2>${esc(t.sections.trips)}</h2>` +
        table(
          [t.date, t.activity, t.distance, t.time, t.pace],
          r.trips.list.map((x) => [
            x.date,
            t.tripKinds[x.kind] ?? x.kind,
            km(x.distanceM),
            formatDuration(x.movingSec),
            x.kind === 'ride' ? '–' : `${formatPace(paceSecPerKm(x.distanceM, x.movingSec))} /km`,
          ]),
        ) +
        (r.trips.records.length
          ? `<h3>${esc(t.sections.records)}</h3>` +
            table(
              [t.activity, '', t.date],
              r.trips.records.map((x) => [
                t.recordNames[x.key] ?? x.key,
                x.unit === 'seconds' ? formatDuration(x.value) : x.key === 'mostClimb' ? `${num(x.value)} m` : km(x.value),
                x.date,
              ]),
            )
          : ''),
    );
  }
  if (r.body) {
    parts.push(
      `<h2>${esc(t.sections.body)}</h2><p>${esc(t.weight)}: ${num(r.body.weightKg)} kg · ${esc(t.age)}: ${r.body.ageYears} · ${esc(t.height)}: ${r.body.heightCm} cm</p>`,
    );
  }
  if (r.food) {
    parts.push(
      `<h2>${esc(t.sections.food)}</h2>` +
        table([t.date, t.kcal, t.protein], r.food.perDay.map((d) => [d.date, num(d.kcal), `${num(d.proteinG)} g`])),
    );
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  body { font-family: -apple-system, Helvetica, Arial, sans-serif; color: #15191C; margin: 32px; font-size: 12px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 22px 0 6px; color: #5B47B8; border-bottom: 1px solid #E6E3EE; padding-bottom: 4px; }
  h3 { font-size: 13px; margin: 14px 0 6px; }
  .sub { color: #4A5056; margin: 0 0 12px; }
  .big { font-size: 15px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; margin-top: 6px; }
  th, td { text-align: left; padding: 5px 6px; border-bottom: 1px solid #EEE; vertical-align: top; }
  th { background: #F6F7FB; font-weight: 600; }
  .note { margin-top: 28px; color: #4A5056; font-size: 10px; }
</style></head><body>
<h1>${esc(t.title)}</h1>
<p class="sub">${esc(t.period(r.name, r.days, r.createdDate))}</p>
${parts.join('\n')}
<p class="note">${esc(t.disclaimer)}</p>
</body></html>`;
}
