import type { ClientReport } from '../share/report';
import { buildClientPlanSystemPrompt, buildProgressReviewPrompt, buildTrainerMealSystemPrompt, describeClientReport, parseTrainerMealReply } from './client-plan';

const report: ClientReport = {
  clientId: 'a',
  name: 'Sara',
  createdDate: '2026-12-06',
  days: 7,
  parts: ['training', 'activity'],
  sports: ['running'],
  activity: { activeDays: 3, minutes: 140, kcal: 900, sessions: 3, byType: { strength: 60, cardio: 80 } },
  training: { planName: 'Helkrop', workouts: [{ date: '2026-12-02', name: 'Helkrop A', type: 'strength', minutes: 60, kcal: 300, exercises: [{ name: 'Squat', sets: [[8, 50]] }] }] },
};

describe('træner-AI', () => {
  it('beskriver kun det, klienten har delt', () => {
    const text = describeClientReport(report).join('\n');
    expect(text).toContain('Sara');
    expect(text).toContain('Squat 8×50');
    expect(text).not.toContain('Krop:');
    expect(text).not.toContain('Mad:');
  });

  it('bygger en systembesked til træneren med regler og planformat', () => {
    const s = buildClientPlanSystemPrompt(report, 'Mads');
    expect(s).toContain('personlig træner (Mads)');
    expect(s).toContain('følg trænerens idéer');
    expect(s).toContain('Stil aldrig diagnoser');
    expect(s).toContain('"plan"');
  });

  it('virker også uden en bestemt klient', () => {
    const s = buildClientPlanSystemPrompt(null, 'Mads');
    expect(s).toContain('deles med en eller flere klienter');
    expect(s).not.toContain('Klientens rapport');
  });

  it('kostplan fra træneren: læser plan med kcal-mål og afviser urealistiske mål', () => {
    expect(buildTrainerMealSystemPrompt(report, 'Mads')).toContain('KOSTPLAN-TILSTAND FOR EN TRÆNER');
    const ok = parseTrainerMealReply(
      JSON.stringify({ reply: 'Her er planen', plan: { targetKcal: 2200, meals: [{ slot: 'lunch', options: [{ name: 'Kylling og ris', kcal: 700, proteinG: 50, carbsG: 80, fatG: 15, ingredients: ['kylling'], tags: ['meat'] }] }] } }),
    );
    expect(ok.plan?.targetKcal).toBe(2200);
    expect(parseTrainerMealReply(JSON.stringify({ reply: 'x', plan: { targetKcal: 300, meals: [] } })).plan).toBeNull();
    expect(parseTrainerMealReply('bare tekst').reply).toBe('bare tekst');
  });

  it('AI-vurdering bygger på de beregnede tal', () => {
    const p = buildProgressReviewPrompt(report, { ...report, createdDate: '2026-12-13' }, [{ key: 'minutes', before: 140, after: 180, changePct: 29, direction: 'better' }], 'Mads');
    expect(p).toContain('minutes: 140 → 180 (+29 %, better)');
    expect(p).toContain('gæt aldrig');
  });
});

describe('klient under 18', () => {
  const { describeClientReport: describe18 } = jest.requireActual('./client-plan') as typeof import('./client-plan');
  it('tilføjer børneregler', () => {
    const base = { name: 'Ali', createdDate: '2026-12-01', days: 7, parts: [] } as unknown as Parameters<typeof describe18>[0];
    const young = describe18({ ...base, body: { sex: 'male', ageYears: 14, heightCm: 165, weightKg: 52 } } as typeof base).join('\n');
    const adult = describe18({ ...base, body: { sex: 'male', ageYears: 30, heightCm: 180, weightKg: 80 } } as typeof base).join('\n');
    expect(young).toContain('under 18');
    expect(adult).not.toContain('under 18');
  });
});
