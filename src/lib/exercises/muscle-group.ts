/**
 * Muskelgruppe for en øvelse – til den farvede mærkat i listen (fx "Bryst" i lilla).
 * Først bibliotekets muskler, ellers ord i navnet (engelsk og dansk/svensk), så sport og kondition.
 */
export type MuscleGroup = 'chest' | 'back' | 'legs' | 'shoulders' | 'arms' | 'core' | 'cardio' | 'mobility' | 'sport';

const BY_MUSCLE: Record<string, MuscleGroup> = {
  chest: 'chest',
  lats: 'back',
  'middle back': 'back',
  'lower back': 'back',
  traps: 'back',
  quadriceps: 'legs',
  hamstrings: 'legs',
  glutes: 'legs',
  calves: 'legs',
  adductors: 'legs',
  abductors: 'legs',
  shoulders: 'shoulders',
  biceps: 'arms',
  triceps: 'arms',
  forearms: 'arms',
  abdominals: 'core',
  neck: 'shoulders',
};

/** Rækkefølgen betyder noget: sport og kondition før muskler (fx "Interval: fast run"). */
const WORDS: readonly (readonly [RegExp, MuscleGroup])[] = [
  [/padel|tennis|badminton|golf|basket|volley|handb|håndbold|football|soccer|fodbold|danc|dans|court|team practice|shadow swing/, 'sport'],
  [/(^|[\s-])(run|jog)|sprint|stride|løb|walk|(^|\s)gå(\s|$)|gåtur|(^|\s)ride|bike|cycl|cykl|swim|svøm|simning|rowing machine|romaskine|jump rope|sjip|skipping|bound|hike|vandr|boxing|shadow box|skyggebok|heavy bag|bokses/, 'cardio'],
  [/stretch|stræk|yoga|cat-cow|child|downward|mobil|hip flexor|world/, 'mobility'],
  [/plank|planke|crunch|sit-up|dead bug|russian|twist|leg raise|benløft|mountain|ab |abs|mave|core|superman|bird dog/, 'core'],
  [/bench|bænk|chest|bryst|push-up|pushup|armstræk|fly|dip/, 'chest'],
  [/(^|\s)row|roning|pull|pulldown|chin|(^|\s)lat |ryg|back ext|face pull|external rotation|udadrotation/, 'back'],
  [/shoulder|skulder|overhead press|military|lateral raise|sideløft|sidehæv|push press|arnold/, 'shoulders'],
  [/curl|biceps|triceps|pushdown|extension|kickback/, 'arms'],
  [/squat|lunge|udfald|deadlift|dødløft|leg|ben|calf|læg|hip thrust|bridge|bækken|step|glute|nordic|thruster|swing|jump|hop|chair|stol|stand/, 'legs'],
];

export function muscleGroup(
  e: { name: string; en?: string },
  library?: { primary: readonly string[]; category?: string } | null,
): MuscleGroup | null {
  const text = `${e.en ?? ''} ${e.name}`.toLowerCase();
  // Sport og kondition genkendes på navnet, selv om biblioteket har en muskel.
  const first = WORDS.slice(0, 3).find(([re]) => re.test(text));
  if (first) return first[1];
  for (const m of library?.primary ?? []) {
    const g = BY_MUSCLE[m];
    if (g) return g;
  }
  if (library?.category === 'cardio') return 'cardio';
  if (library?.category === 'stretching') return 'mobility';
  for (const [re, g] of WORDS) if (re.test(text)) return g;
  return null;
}

/** Farver: lys baggrund + mørk tekst fra samme farvefamilie (læsbart, også for svagtseende). */
export const GROUP_COLORS: Record<MuscleGroup, { bg: string; fg: string }> = {
  chest: { bg: '#EEEDFE', fg: '#3C3489' },
  back: { bg: '#E6F1FB', fg: '#0C447C' },
  legs: { bg: '#E1F5EE', fg: '#085041' },
  shoulders: { bg: '#FAECE7', fg: '#712B13' },
  arms: { bg: '#FBEAF0', fg: '#72243E' },
  core: { bg: '#FAEEDA', fg: '#633806' },
  cardio: { bg: '#FCEBEB', fg: '#791F1F' },
  mobility: { bg: '#EAF3DE', fg: '#27500A' },
  sport: { bg: '#F1EFE8', fg: '#444441' },
};
