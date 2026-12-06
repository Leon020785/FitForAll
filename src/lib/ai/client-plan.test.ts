import type { ClientReport } from '../share/report';
import { buildClientPlanSystemPrompt, describeClientReport } from './client-plan';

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
});
