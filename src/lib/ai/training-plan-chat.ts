import { extractJson } from '../meal-plan/parse';
import { parsePlan, type TrainingPlan } from '../training/plan';
import { getReplyLanguage } from './language';

/** Kort beskrivelse af den nuværende plan til coachen. */
export function describeTrainingPlan(plan: TrainingPlan | null): string {
  if (!plan) return 'Brugeren har ingen træningsplan endnu.';
  const days = plan.days
    .map((d) => `${d.name}: ${d.exercises.map((e) => `${e.name} ${e.sets}×${e.reps}`).join(', ')}`)
    .join(' | ');
  return `Brugerens nuværende træningsplan "${plan.name}" (${plan.daysPerWeek}× om ugen, niveau ${plan.level}, mål ${plan.goal}): ${days}`;
}

/**
 * Træningsplan-chat: coachen spørger ind og laver eller retter et program,
 * som brugeren gemmer med ét tryk.
 */
export function buildTrainingPlanInstruction(current: TrainingPlan | null): string {
  return [
    '',
    'DU ER I TRÆNINGSPLAN-TILSTAND.',
    'Hjælp brugeren med at lave eller rette en træningsplan gennem en kort samtale.',
    'Hvis du ikke ved det endnu, så spørg kort (gerne i én besked) om: niveau (begynder/øvet/avanceret), mål, dage om ugen, tid pr. gang, udstyr (fitnesscenter/hjemme/intet) og skader eller smerter.',
    'Har brugeren skader, smerter eller sygdom: anbefal at tale med lægen eller en fysioterapeut først, og vælg skånsomme øvelser.',
    'Vælg opdeling efter niveau og dage: begyndere og 2–3 dage → helkrop; 4 dage → overkrop/underkrop; 5–6 dage og øvede → push/pull/legs. Seniorer og helt nye: styrke og balance.',
    'Følg anerkendte anbefalinger (WHO 2020 og Sundhedsstyrelsen): styrketræning for alle store muskelgrupper mindst 2 dage om ugen, og for ældre også balancetræning.',
    'Brug progressiv belastning: læg lidt vægt eller en gentagelse på, når alle sæt klares. Planlæg hviledage.',
    'Ønsker brugeren en ændring, så returnér HELE den opdaterede plan.',
    describeTrainingPlan(current),
    '',
    'Svar ALTID med JSON (ingen anden tekst) i dette format:',
    `{"reply":"din korte besked til brugeren på ${getReplyLanguage()}","plan":null}`,
    '"plan" er enten null eller:',
    '{"name":"Push / pull / legs","level":"intermediate","goal":"muscle","daysPerWeek":3,"equipment":"gym","notes":"kort råd om rækkefølge og hviledage","days":[{"id":"push","name":"Push","focus":"Bryst, skuldre og triceps","exercises":[{"name":"Bænkpres","en":"Barbell Bench Press","sets":4,"reps":"6–8","restSec":150,"note":"valgfri kort teknik-tip"}]}]}',
    'level er én af: beginner, intermediate, advanced. goal er én af: muscle, strength, weightloss, fitness, health. equipment er én af: gym, home, none.',
    `Øvelsesnavne på ${getReplyLanguage()}, eller det navn man normalt bruger i et fitnesscenter. 4–7 øvelser pr. pas. "en" er øvelsens almindelige engelske navn (fx "Barbell Squat", "Leg Press", "Seated Cable Rows"), så appen kan vise billeder.`,
  ].join('\n');
}

export interface TrainingPlanReply {
  reply: string;
  plan: TrainingPlan | null;
}

export function parseTrainingPlanReply(text: string): TrainingPlanReply {
  let envelope: { reply?: unknown; plan?: unknown };
  try {
    envelope = extractJson(text) as { reply?: unknown; plan?: unknown };
  } catch {
    return { reply: text.trim(), plan: null };
  }
  return {
    reply: typeof envelope.reply === 'string' ? envelope.reply.trim() : '',
    plan: parsePlan(envelope.plan),
  };
}
