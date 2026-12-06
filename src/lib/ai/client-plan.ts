/**
 * Træner-AI: træneren skriver sine idéer, og AI'en laver en plan til en bestemt klient
 * ud fra klientens seneste rapport. Planen gemmes ikke hos træneren – den deles med klienten.
 */
import type { ClientReport } from '../share/report';
import { GUARDRAILS } from './coach-prompt';
import { getReplyLanguage } from './language';
import { buildTrainingPlanInstruction } from './training-plan-chat';

/** Klientens rapport som korte linjer til AI'en. Kun det, klienten selv har delt. */
export function describeClientReport(r: ClientReport): string[] {
  const lines = [`Klient: ${r.name}. Rapport fra ${r.createdDate} for de sidste ${r.days} dage. Delt: ${r.parts.join(', ') || 'intet'}.`];
  if (r.sports?.length) lines.push(`Sport: ${r.sports.join(', ')}.`);
  if (r.body) lines.push(`Krop: ${r.body.sex === 'female' ? 'kvinde' : 'mand'}, ${r.body.ageYears} år, ${r.body.heightCm} cm, ${r.body.weightKg} kg.`);
  if (r.activity) {
    const byType = Object.entries(r.activity.byType)
      .map(([k, v]) => `${k} ${v} min`)
      .join(', ');
    lines.push(`Aktivitet: ${r.activity.sessions} træninger på ${r.activity.activeDays} dage, ${r.activity.minutes} min, ca. ${Math.round(r.activity.kcal)} kcal (${byType}).`);
  }
  if (r.training) {
    if (r.training.planName) lines.push(`Nuværende plan: ${r.training.planName}.`);
    for (const w of r.training.workouts.slice(-12)) {
      const ex = (w.exercises ?? []).map((e) => `${e.name} ${e.sets.map(([reps, kg]) => `${reps}×${kg}`).join('/')}`).join('; ');
      lines.push(`- ${w.date} ${w.name} ${w.minutes} min${ex ? `: ${ex}` : ''}`);
    }
  }
  if (r.trips?.list.length) {
    lines.push(
      `GPS-ture: ${r.trips.list.map((t) => `${t.date} ${t.kind} ${(t.distanceM / 1000).toFixed(1)} km på ${Math.round(t.movingSec / 60)} min`).join('; ')}.`,
    );
  }
  if (r.trips?.records.length) lines.push(`Rekorder: ${r.trips.records.map((x) => `${x.key} ${x.value} ${x.unit}`).join(', ')}.`);
  if (r.goal) lines.push(`Ugemål: ${r.goal.done} af ${r.goal.target} (${r.goal.kind}).`);
  if (r.food?.perDay.length) {
    const avg = Math.round(r.food.perDay.reduce((s, d) => s + d.kcal, 0) / r.food.perDay.length);
    lines.push(`Mad: gennemsnit ca. ${avg} kcal/dag over ${r.food.perDay.length} loggede dage.`);
  }
  return lines;
}

export function buildClientPlanSystemPrompt(report: ClientReport, trainerName: string): string {
  return [
    `Du er FitForAll-assistenten for en personlig træner${trainerName ? ` (${trainerName})` : ''}. Svar altid på ${getReplyLanguage()}.`,
    `Træneren laver en træningsplan til sin klient ${report.name}. Træneren er fagpersonen: følg trænerens idéer og ønsker, og foreslå kun ændringer, hvis noget er risikabelt – forklar så kort hvorfor.`,
    'Spørg ikke om oplysninger, der står i klientens rapport herunder. Spørg kun kort, hvis noget vigtigt mangler.',
    'Lav planen konkret og klar til at dele: tilpas den til klientens sport, niveau og seneste træning.',
    '',
    'Klientens rapport:',
    ...describeClientReport(report),
    '',
    'Regler, du altid skal følge:',
    ...GUARDRAILS.map((g) => `- ${g}`),
    buildTrainingPlanInstruction(null).replace('Hjælp brugeren', 'Hjælp træneren'),
  ].join('\n');
}
