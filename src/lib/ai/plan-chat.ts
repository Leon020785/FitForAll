import { DIET_EXCLUDES, type DietPreferences } from '../diet';
import { extractJson, parseMealPlan, type ParsedPlan } from '../meal-plan/parse';

/**
 * Kostplan-chat: brugeren fortæller, hvad de kan lide, og coachen bygger eller
 * ændrer planen. AI'en svarer altid med en "kuvert": tekst til brugeren + evt. en ny plan.
 */
export function buildPlanChatInstruction(targetKcal: number, diet: DietPreferences): string {
  const avoid = [...DIET_EXCLUDES[diet.diet], ...diet.excludedFoods];
  return [
    '',
    'DU ER I KOSTPLAN-TILSTAND.',
    'Hjælp brugeren med at sammensætte eller ændre dagens kostplan gennem en kort samtale.',
    'Spørg kort ind til, hvad brugeren kan lide, hvor mange måltider de foretrækker, og om de træner i dag – men højst 2–3 spørgsmål, før du laver planen.',
    `Planen skal samlet ramme ca. ${targetKcal} kcal, med 3 valgmuligheder pr. måltid.`,
    avoid.length > 0 ? `Planen må IKKE indeholde: ${avoid.join(', ')}.` : '',
    'Ønsker brugeren en ændring, så returnér HELE den opdaterede plan med ændringen.',
    '',
    'Svar ALTID med JSON (ingen anden tekst) i dette format:',
    '{"reply":"din korte besked til brugeren på dansk","plan":null}',
    'Når du laver eller ændrer planen, er "plan" et objekt i præcis dette format:',
    '{"meals":[{"slot":"breakfast","time":"07:00","options":[{"name":"...","kcal":420,"proteinG":20,"carbsG":55,"fatG":12,"ingredients":["60 g havregryn"],"tags":["dairy","plant","highCarb"]}]}]}',
    'slot er én af: breakfast, lunch, preWorkout, postWorkout, snack, dinner.',
    'tags er dem af disse, der passer: meat, fish, dairy, egg, honey, plant, highCarb.',
  ]
    .filter((line, i, all) => line !== '' || all[i - 1] !== '')
    .join('\n');
}

export interface PlanChatReply {
  reply: string;
  /** Ny eller ændret plan, valideret og filtreret – eller null. */
  parsed: ParsedPlan | null;
}

/**
 * Læser kuverten. Er planen ugyldig, viser vi stadig AI'ens tekst, men gemmer ikke planen.
 * Svarer AI'en med almindelig tekst i stedet for JSON, bruges teksten som den er.
 */
export function parsePlanChatReply(text: string, targetKcal: number, diet: DietPreferences): PlanChatReply {
  let envelope: { reply?: unknown; plan?: unknown };
  try {
    envelope = extractJson(text) as { reply?: unknown; plan?: unknown };
  } catch {
    return { reply: text.trim(), parsed: null };
  }

  const reply = typeof envelope.reply === 'string' ? envelope.reply.trim() : '';
  let parsed: ParsedPlan | null = null;
  if (envelope.plan && typeof envelope.plan === 'object') {
    try {
      parsed = parseMealPlan(JSON.stringify(envelope.plan), targetKcal, diet);
    } catch {
      parsed = null;
    }
  }
  return { reply, parsed };
}
