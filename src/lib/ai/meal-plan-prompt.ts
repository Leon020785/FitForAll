import { DIET_EXCLUDES, type DietPreferences } from '../diet';
import { describeEatingTimes, type EatingTimes } from '../eating-times';
import { getReplyLanguage } from './language';

/**
 * Beder AI'en om en kostplan som ren JSON, så appen selv kan vise den pænt.
 * Appen validerer og filtrerer svaret bagefter (lib/meal-plan/parse.ts).
 */
export function buildMealPlanRequest(
  targetKcal: number,
  diet: DietPreferences,
  trainsToday: boolean,
  eatingTimes?: EatingTimes,
): string {
  const avoid = [...DIET_EXCLUDES[diet.diet], ...diet.excludedFoods];
  return [
    `Lav en kostplan for i dag på i alt ca. ${targetKcal} kcal.`,
    trainsToday
      ? 'Brugeren træner i dag: medtag et måltid før og/eller efter træning (slot "preWorkout"/"postWorkout").'
      : 'Brugeren træner ikke i dag.',
    eatingTimes ? describeEatingTimes(eatingTimes) : 'Brug almindelige spisetider.',
    'Giv 3 forskellige valgmuligheder pr. måltid med nogenlunde samme kcal, så alle kombinationer rammer dagens total.',
    'Brug almindelige retter og råvarer fra brugerens hverdag, der er nemme at købe og lave.',
    avoid.length > 0 ? `Må IKKE indeholde: ${avoid.join(', ')}.` : '',
    '',
    'Svar KUN med JSON (ingen anden tekst) i præcis dette format:',
    '{"meals":[{"slot":"breakfast","time":"07:00","options":[{"name":"...","kcal":420,"proteinG":20,"carbsG":55,"fatG":12,"ingredients":["..."],"tags":["dairy","plant","highCarb"]}]}]}',
    'slot er én af: breakfast, lunch, preWorkout, postWorkout, snack, dinner.',
    'tags er dem af disse, der passer: meat, fish, dairy, egg, honey, plant, highCarb.',
    `ingredients er korte navne på ${getReplyLanguage()}, gerne med mængde, fx "60 g havregryn".`,
  ]
    .filter((line) => line !== '')
    .join('\n');
}
