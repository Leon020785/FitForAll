import { DIET_EXCLUDES, DIET_TYPES, type DietPreferences, type DietType } from '../diet';
import { isTime } from '../eating-times';
import { ACTIVITY_FACTORS, type ActivityLevel, type Sex } from '../energy';
import { extractJson, parseMealPlan, type ParsedPlan } from '../meal-plan/parse';
import { getReplyLanguage } from './language';

/**
 * Kostplan-chat: brugeren fortæller, hvad de kan lide, og coachen bygger eller
 * ændrer planen. AI'en svarer altid med en "kuvert": tekst til brugeren + evt. en ny plan.
 */
const PROFILE_FORMAT =
  '{"sex":"female","ageYears":50,"heightCm":165,"weightKg":70,"activity":"light","diet":"omnivore","excludedFoods":["fisk"]}';

/**
 * targetKcal = null betyder, at profilen mangler: så skal coachen først spørge ind
 * og returnere profilen, som brugeren gemmer med ét tryk, før planen laves.
 */
/** minor: brugeren er under 18 – så ingen kostplan med kalorier, kun madråd (se lib/age.ts). */
export function buildPlanChatInstruction(targetKcal: number | null, diet: DietPreferences, minor = false): string {
  const avoid = [...DIET_EXCLUDES[diet.diet], ...diet.excludedFoods];
  const lines = [
    '',
    'DU ER I KOSTPLAN-TILSTAND.',
    'Hjælp brugeren med at sammensætte eller ændre dagens kostplan gennem en kort, venlig samtale.',
  ];

  if (minor) {
    lines.push(
      'Brugeren er under 18 år. Lav IKKE en kostplan med kalorier, og "plan" er altid null.',
      'Giv i stedet enkle, gode madråd og eksempler på måltider og mellemmåltider til en ung, der træner: nok mad, varieret, frugt og grønt, vand, og mad før og efter træning.',
      avoid.length > 0 ? `Foreslå IKKE: ${avoid.join(', ')}.` : '',
    );
  } else if (targetKcal === null) {
    lines.push(
      'Brugerens profil mangler. Spørg kort efter: køn, alder, højde, vægt, hvor aktiv deres hverdag er (job og daglig gang – IKKE træning), kostform og mad de ikke tåler eller ikke kan lide. Spørg gerne om flere ting i samme besked.',
      'Når du har det hele, så opsummér kort og returnér det i "profile". Lav IKKE en plan endnu – vent til brugeren har gemt profilen.',
    );
  } else {
    lines.push(
      'Spørg kort ind til, hvad brugeren kan lide, hvor mange måltider de foretrækker, og om de træner i dag – højst 2–3 spørgsmål, før du laver planen.',
      `Planen skal samlet ramme ca. ${targetKcal} kcal, med 3 valgmuligheder pr. måltid.`,
      avoid.length > 0 ? `Planen må IKKE indeholde: ${avoid.join(', ')}.` : '',
      'Ønsker brugeren en ændring, så returnér HELE den opdaterede plan med ændringen.',
      'Fortæller brugeren noget nyt om sig selv (fx ny vægt eller kostform), så returnér den opdaterede profil i "profile".',
      'Nævner brugeren selv sine spisetider (fx "jeg spiser først kl. 13" eller "jeg arbejder om natten"), så byg planen efter dem OG returnér første og sidste måltid i "eatingTimes". Ellers er "eatingTimes" null.',
    );
  }

  lines.push(
    '',
    'Svar ALTID med JSON (ingen anden tekst) i dette format:',
    `{"reply":"din korte besked til brugeren på ${getReplyLanguage()}","profile":null,"plan":null,"eatingTimes":null}`,
    '"eatingTimes" er enten null eller {"first":"13:00","last":"23:00"} (24-timers ur).',
    `"profile" er enten null eller: ${PROFILE_FORMAT}`,
    'activity beskriver hverdagen uden træning og er én af: sedentary, light, moderate, active, veryActive. diet er én af: omnivore, vegetarian, vegan, pescetarian, carnivore, keto, other.',
    '"plan" er enten null eller:',
    '{"meals":[{"slot":"breakfast","time":"07:00","options":[{"name":"...","kcal":420,"proteinG":20,"carbsG":55,"fatG":12,"ingredients":["60 g havregryn"],"tags":["dairy","plant","highCarb"]}]}]}',
    'ingredients SKAL altid have en mængde i gram (eller ml), fx "60 g havregryn", "2 æg (ca. 120 g)", "250 ml mælk".',
    'slot er én af: breakfast, lunch, preWorkout, postWorkout, snack, dinner.',
    'tags er dem af disse, der passer: meat, fish, dairy, egg, honey, plant, highCarb.',
  );
  return lines.filter((line, i, all) => line !== '' || all[i - 1] !== '').join('\n');
}

/** En profil foreslået af coachen – vises som "Gem i profil?"-kort, før den gemmes. */
export interface ProfileSuggestion {
  sex: Sex;
  ageYears: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  diet: DietType;
  excludedFoods: string[];
}

/** Læser og validerer coachens profilforslag. Ugyldige eller ufuldstændige forslag giver null. */
export function parseProfileSuggestion(raw: unknown): ProfileSuggestion | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const p = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
  const age = num(p.ageYears);
  const height = num(p.heightCm);
  const weight = num(p.weightKg);
  if (p.sex !== 'male' && p.sex !== 'female') return null;
  if (age === null || height === null || weight === null) return null;
  if (typeof p.activity !== 'string' || !(p.activity in ACTIVITY_FACTORS)) return null;
  const diet = DIET_TYPES.includes(p.diet as DietType) ? (p.diet as DietType) : 'omnivore';
  const excludedFoods = Array.isArray(p.excludedFoods)
    ? p.excludedFoods.filter((f): f is string => typeof f === 'string' && f.trim() !== '')
    : [];
  return {
    sex: p.sex,
    ageYears: age,
    heightCm: height,
    weightKg: weight,
    activity: p.activity as ActivityLevel,
    diet,
    excludedFoods,
  };
}

export interface PlanChatReply {
  reply: string;
  /** Ny eller ændret plan, valideret og filtreret – eller null. */
  parsed: ParsedPlan | null;
  /** Profilforslag, som brugeren skal bekræfte – eller null. */
  profile: ProfileSuggestion | null;
  /** Spisetider, brugeren selv nævnte i chatten – vises som "Gem som mine spisetider". */
  eatingTimes: { first: string; last: string } | null;
}

/**
 * Læser kuverten. Er planen ugyldig, viser vi stadig AI'ens tekst, men gemmer ikke planen.
 * Svarer AI'en med almindelig tekst i stedet for JSON, bruges teksten som den er.
 */
export function parsePlanChatReply(
  text: string,
  targetKcal: number | null,
  diet: DietPreferences,
): PlanChatReply {
  let envelope: { reply?: unknown; plan?: unknown; profile?: unknown; eatingTimes?: unknown };
  try {
    envelope = extractJson(text) as typeof envelope;
  } catch {
    return { reply: text.trim(), parsed: null, profile: null, eatingTimes: null };
  }

  const reply = typeof envelope.reply === 'string' ? envelope.reply.trim() : '';
  let parsed: ParsedPlan | null = null;
  if (targetKcal !== null && envelope.plan && typeof envelope.plan === 'object') {
    try {
      parsed = parseMealPlan(JSON.stringify(envelope.plan), targetKcal, diet);
    } catch {
      parsed = null;
    }
  }
  const et = envelope.eatingTimes as { first?: unknown; last?: unknown } | null | undefined;
  const eatingTimes = et && isTime(et.first) && isTime(et.last) ? { first: et.first, last: et.last } : null;
  return { reply, parsed, profile: parseProfileSuggestion(envelope.profile), eatingTimes };
}

/**
 * Til den almindelige coach-chat, hvor planen ikke kan ændres.
 * Uden denne linje kan AI'en finde på at sige "jeg har rettet planen", selvom intet er sket.
 */
export const NO_PLAN_EDIT_NOTE =
  'Du kan ikke selv ændre kostplanen i denne samtale, og sig aldrig, at du har ændret den. ' +
  'Vil brugeren ændre planen (fx tilføje gram), så brug koden [[plan-edit:ønske]] (se HANDLINGER I APPEN), så åbner appen kostplan-chatten. ' +
  'Vil brugeren logge mad, træning, vand eller søvn, så brug koderne under HANDLINGER I APPEN – henvis ikke til andre skærme.';

/** Billeder i kostplan-chatten: fx køleskabet, indkøb eller en ret. */
export const PLAN_PHOTO_NOTE =
  'Sender brugeren et billede (fx af køleskabet, indkøbte varer eller en ret), så brug det: ' +
  'byg eller ret planen med det, der er på billedet, og hold dig stadig til kcal-målet og fravalgene.';

/** Billeder i den almindelige coach-chat. */
export const CHAT_PHOTO_NOTE =
  'Sender brugeren et billede (fx en næringsdeklaration, en ret, et kosttilskud eller en træningsmaskine), ' +
  'så forklar kort, hvad du ser, og hvad det betyder for brugeren. Vær ærlig, når du er usikker. ' +
  'Vurdér aldrig kroppe på billeder og stil aldrig diagnoser ud fra billeder – henvis til lægen ved tvivl om helbred.';

/** Som CHAT_PHOTO_NOTE, men for voksne, der må få træningsråd ud fra et billede af sig selv (se BODY_PHOTO_IN_CHAT). */
export const CHAT_PHOTO_NOTE_ADULT =
  'Sender brugeren et billede (fx en næringsdeklaration, en ret, et kosttilskud eller en træningsmaskine), ' +
  'så forklar kort, hvad du ser, og hvad det betyder for brugeren. Vær ærlig, når du er usikker. ' +
  'Stil aldrig diagnoser ud fra billeder – henvis til lægen ved tvivl om helbred.';
