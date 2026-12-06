import { extractJson } from '../meal-plan/parse';
import { parseWorkouts, sumBurned, type Workout, type WorkoutEntry } from '../training/training';
import { getReplyLanguage } from './language';

/** Kort opsummering af dagens træning til coachen. */
export function describeTraining(entries: WorkoutEntry[]): string {
  if (entries.length === 0) return 'Brugeren har ikke logget nogen træning i dag.';
  const total = sumBurned(entries);
  const list = entries
    .map((e) => {
      const sets = e.exercises.map((x) => `${x.name} ${x.sets.map((s) => `${s.reps}×${s.kg} kg`).join(', ')}`);
      return `${e.name} ${e.minutes} min${sets.length ? ` (${sets.join('; ')})` : ''}`;
    })
    .join('; ');
  return `Brugeren har i dag trænet: ${list}. Ca. ${total.kcal} kcal forbrændt ud over hvile.`;
}

/** De sidste ~14 dages træning og fremgang, så coachen kan give personlige forslag uden at spørge. */
export function describeRecentTraining(report: {
  count: number;
  totalMinutes: number;
  activeDays: number;
  progress: { name: string; firstKg: number; lastKg: number; diff: number }[];
}, kcal: number): string {
  if (report.count === 0) return 'Brugeren har ikke logget træning de sidste 14 dage.';
  const progress = report.progress
    .slice(0, 3)
    .map((p) => `${p.name} ${p.firstKg}→${p.lastKg} kg`)
    .join(', ');
  return (
    `De sidste 14 dage: ${report.count} træninger på ${report.activeDays} dage, ${report.totalMinutes} min, ca. ${kcal} kcal forbrændt.` +
    (progress ? ` Fremgang: ${progress}.` : ' Ingen målt fremgang i kg endnu.')
  );
}

/**
 * Træningslog-chat: brugeren fortæller, hvad de har trænet,
 * og coachen laver det om til aktiviteter med MET-værdi, som brugeren gemmer med ét tryk.
 * Appen regner selv kcal ud fra MET og vægt, så tallene er ens hver gang.
 */
export function buildTrainingInstruction(today: WorkoutEntry[], weightKg: number | null): string {
  return [
    '',
    'DU ER I TRÆNINGSLOG-TILSTAND.',
    'Brugeren fortæller, hvad de har trænet eller lavet af aktivitet i dag – fx en gåtur, løb, cykling, sport eller styrketræning.',
    'Lav det om til en liste. Giv hver aktivitet en MET-værdi fra Compendium of Physical Activities, der passer til tempo og intensitet.',
    'Ved styrketræning: list øvelserne med sæt (gentagelser og kg), hvis brugeren nævner dem. Mangler tiden, så spørg kort.',
    'Sender brugeren et billede (fx displayet på et løbebånd, en cykel eller et ur), så aflæs tid, distance og tempo derfra.',
    'Det kan også være et screenshot fra en ur- eller træningsapp (fx Apple Fitness, Garmin Connect, Polar Flow, Strava). Aflæs aktivitet, varighed, distance, gennemsnitspuls og kcal. Står der flere aktiviteter, så tag dem alle med.',
    'Viser billedet aktive kcal, så vælg en MET, der giver omtrent det samme: kcal ≈ (MET − 1) × vægt (kg) × timer. Skriv gennemsnitspuls i navnet, fx "Cykling 32 km · puls 142".',
    'Kan du ikke læse billedet sikkert, så sig det og bed om tiden og aktiviteten i stedet. Gæt aldrig tal.',
    'Skriv distance og detaljer i navnet, når brugeren nævner dem, fx "Svømning 1.500 m crawl", "Løb 5 km" eller "Boksning 6 × 3 min runder".',
    'Returnér KUN det nye fra brugerens seneste besked. Retter brugeren i din seneste liste, så returnér hele den rettede liste.',
    describeTraining(today),
    weightKg === null ? 'Brugerens vægt mangler; nævn kort, at profilen skal udfyldes for at se forbrændingen.' : '',
    'Ros indsatsen. Anbefal aldrig træning som straf for mad, og aldrig at spise mindre for at "tjene" kalorier ind.',
    '',
    'Svar ALTID med JSON (ingen anden tekst) i dette format:',
    `{"reply":"din korte besked til brugeren på ${getReplyLanguage()}","workouts":null}`,
    '"workouts" er enten null eller:',
    '[{"name":"Løb","type":"cardio","minutes":30,"met":9.8,"exercises":[]},{"name":"Styrketræning – bryst","type":"strength","minutes":45,"met":5,"exercises":[{"name":"Bænkpres","sets":[{"reps":8,"kg":80}]}]}]',
    'type er én af: cardio, strength, sport, other.',
  ]
    .filter((line, i, all) => line !== '' || all[i - 1] !== '')
    .join('\n');
}

export interface TrainingReply {
  reply: string;
  workouts: Workout[] | null;
}

export function parseTrainingReply(text: string): TrainingReply {
  let envelope: { reply?: unknown; workouts?: unknown };
  try {
    envelope = extractJson(text) as { reply?: unknown; workouts?: unknown };
  } catch {
    return { reply: text.trim(), workouts: null };
  }
  return {
    reply: typeof envelope.reply === 'string' ? envelope.reply.trim() : '',
    workouts: parseWorkouts(envelope.workouts),
  };
}
