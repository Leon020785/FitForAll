/**
 * Træner-AI: træneren skriver sine idéer, og AI'en laver en plan til en bestemt klient
 * ud fra klientens seneste rapport. Planen gemmes ikke hos træneren – den deles med klienten.
 */
import { extractJson, parseMealPlan } from '../meal-plan/parse';
import type { MealPlan } from '../meal-plan/types';
import type { ClientReport } from '../share/report';
import { GUARDRAILS } from './coach-prompt';
import { ADULT_AGE } from '../age';
import { getReplyLanguage } from './language';
import { buildTrainingPlanInstruction } from './training-plan-chat';

/** Klientens rapport som korte linjer til AI'en. Kun det, klienten selv har delt. */
export function describeClientReport(r: ClientReport): string[] {
  const lines = [`Klient: ${r.name}. Rapport fra ${r.createdDate} for de sidste ${r.days} dage. Delt: ${r.parts.join(', ') || 'intet'}.`];
  if (r.sports?.length) lines.push(`Sport: ${r.sports.join(', ')}.`);
  if (r.body) lines.push(`Krop: ${r.body.sex === 'female' ? 'kvinde' : 'mand'}, ${r.body.ageYears} år, ${r.body.heightCm} cm, ${r.body.weightKg} kg.`);
  // Klient under 18: samme børneregler som i coachen (se lib/age.ts).
  if (r.body && r.body.ageYears < ADULT_AGE) {
    lines.push(
      'VIGTIGT: Klienten er under 18 år. Ingen kaloriemål, intet kalorieunderskud og ingen vægttab. Tal ikke om kropsfedt eller udseende. Kostplaner: nok mad til vækst og sport. Træning: alderssvarende, god teknik, under opsyn. Ved bekymring: henvis til forældre, skolesundhedsplejerske eller læge.',
    );
  }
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

function trainerIntro(report: ClientReport | null, trainerName: string, what: string): string[] {
  return [
    `Du er FitForAll-assistenten for en personlig træner${trainerName ? ` (${trainerName})` : ''}. Svar altid på ${getReplyLanguage()}.`,
    report
      ? `Træneren laver en ${what} til sin klient ${report.name}. Træneren er fagpersonen: følg trænerens idéer og ønsker, og foreslå kun ændringer, hvis noget er risikabelt – forklar så kort hvorfor.`
      : `Træneren laver en ${what}, som kan deles med en eller flere klienter. Træneren er fagpersonen: følg trænerens idéer og ønsker, og foreslå kun ændringer, hvis noget er risikabelt – forklar så kort hvorfor.`,
    report
      ? 'Spørg ikke om oplysninger, der står i klientens rapport herunder. Spørg kun kort, hvis noget vigtigt mangler.'
      : 'Spørg kun kort, hvis noget vigtigt mangler (fx niveau, mål eller dage om ugen).',
    ...(report ? ['', 'Klientens rapport:', ...describeClientReport(report)] : []),
  ];
}

export function buildClientPlanSystemPrompt(report: ClientReport | null, trainerName: string): string {
  return [
    ...trainerIntro(report, trainerName, 'træningsplan'),
    'Lav planen konkret og klar til at dele' + (report ? ': tilpas den til klientens sport, niveau og seneste træning.' : '.'),
    '',
    'Regler, du altid skal følge:',
    ...GUARDRAILS.map((g) => `- ${g}`),
    buildTrainingPlanInstruction(null).replace('Hjælp brugeren', 'Hjælp træneren'),
  ].join('\n');
}

/** Kostplan lavet af træneren. Kostplanen tilpasses alligevel klientens fravalg, når den modtages. */
export function buildTrainerMealSystemPrompt(report: ClientReport | null, trainerName: string): string {
  return [
    ...trainerIntro(report, trainerName, 'kostplan'),
    '',
    'Regler, du altid skal følge:',
    ...GUARDRAILS.map((g) => `- ${g}`),
    '',
    'DU ER I KOSTPLAN-TILSTAND FOR EN TRÆNER.',
    'Kender du ikke kcal-målet, så spørg træneren om det (eller om klientens køn, alder, højde, vægt og aktivitet, så du kan regne det ud). Spørg også om kostform, fravalg og antal måltider, hvis træneren ikke har nævnt det – højst ét kort spørgsmål ad gangen.',
    'Lav 3 valgmuligheder pr. måltid, og ram samlet ca. kcal-målet. Gå aldrig under en sund grænse – foreslå aldrig et meget lavt indtag.',
    'Ønsker træneren en ændring, så returnér HELE den opdaterede plan.',
    '',
    'Svar ALTID med JSON (ingen anden tekst) i dette format:',
    `{"reply":"din korte besked til træneren på ${getReplyLanguage()}","plan":null}`,
    '"plan" er enten null eller:',
    '{"targetKcal":2200,"meals":[{"slot":"breakfast","time":"07:00","options":[{"name":"...","kcal":420,"proteinG":20,"carbsG":55,"fatG":12,"ingredients":["60 g havregryn"],"tags":["dairy","plant","highCarb"]}]}]}',
    'slot er én af: breakfast, lunch, preWorkout, postWorkout, snack, dinner.',
    'Har træneren selv navngivet måltiderne (fx "Måltid 1"), så tilføj "title":"Måltid 1" på måltidet og behold navnet og tiden.',
  ].join('\n');
}

export function parseTrainerMealReply(text: string): { reply: string; plan: MealPlan | null } {
  let env: { reply?: unknown; plan?: unknown };
  try {
    env = extractJson(text) as { reply?: unknown; plan?: unknown };
  } catch {
    return { reply: text.trim(), plan: null };
  }
  const reply = typeof env.reply === 'string' ? env.reply.trim() : '';
  const raw = env.plan as { targetKcal?: unknown } | null | undefined;
  if (!raw || typeof raw !== 'object' || typeof raw.targetKcal !== 'number' || raw.targetKcal < 800 || raw.targetKcal > 8000) {
    return { reply, plan: null };
  }
  try {
    // Ingen fravalg her: klientens egen app fjerner det, klienten ikke må spise, ved import.
    const parsed = parseMealPlan(JSON.stringify(raw), Math.round(raw.targetKcal), { diet: 'omnivore', excludedFoods: [] });
    return { reply, plan: parsed.plan };
  } catch {
    return { reply, plan: null };
  }
}

/**
 * AI-vurdering til træneren: hvad er blevet bedre/dårligere mellem to rapporter, og hvad træneren
 * kan gøre nu. Svaret er kort tekst (ingen JSON).
 */
export function buildProgressReviewPrompt(
  before: ClientReport,
  after: ClientReport,
  rows: { key: string; before: number; after: number; changePct: number; direction: string }[],
  trainerName: string,
): string {
  return [
    `Du er FitForAll-assistenten for en personlig træner${trainerName ? ` (${trainerName})` : ''}. Svar altid på ${getReplyLanguage()}.`,
    `Vurdér klienten ${after.name}s udvikling mellem to rapporter, kort og konkret til træneren.`,
    'Struktur: 1) Det, der er gået godt (med tal). 2) Det, der er gået tilbage eller står stille (med tal). 3) 2–3 konkrete forslag til trænerens næste skridt (plan, belastning, vaner).',
    'Brug kun tallene herunder – gæt aldrig. Er data spinkle (få træninger eller kort periode), så sig det.',
    'Vægt og kcal: vurdér kun i forhold til klientens mål, hvis det fremgår; ellers beskriv ændringen neutralt.',
    'Højst ca. 150 ord. Ingen diagnoser; ved smerter eller sygdom: anbefal læge eller fysioterapeut.',
    '',
    `Tidligere rapport (${before.createdDate}, ${before.days} dage):`,
    ...describeClientReport(before),
    '',
    `Nyeste rapport (${after.createdDate}, ${after.days} dage):`,
    ...describeClientReport(after),
    '',
    'Beregnet udvikling (pr. uge, direction = better/worse/same/neutral):',
    ...rows.map((r) => `- ${r.key}: ${r.before} → ${r.after} (${r.changePct > 0 ? '+' : ''}${r.changePct} %, ${r.direction})`),
    '',
    'Regler:',
    ...GUARDRAILS.map((g) => `- ${g}`),
  ].join('\n');
}
