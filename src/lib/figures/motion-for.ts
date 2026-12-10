/**
 * Finder den animerede figur til en øvelse eller sportsgren.
 * Først navnet (engelsk fra biblioteket + det viste navn), så musklerne, så kategorien.
 */
import type { MotionId } from './poses';

/** Rækkefølgen betyder noget: de mest præcise ord står først. */
const RULES: readonly (readonly [RegExp, MotionId])[] = [
  // Udholdenhed og sport
  [/padel|tennis|badminton|squash|pickleball|forehand|backhand|shadow ?swing/, 'racket'],
  [/(^|\s)serve|serv(\s|$)/, 'serve'],
  [/golf/, 'golf'],
  [/basket|jump ?shot|free ?throw/, 'shoot'],
  [/volley/, 'volley'],
  [/handb[oa]ll|håndbold|throw|kast/, 'throwBall'],
  [/football|soccer|fodbold|fotboll|(^|\s)kick(s|ing)?(\s|$)|spark/, 'kick'],
  [/danc(e|ing)(?!r)|(^|\s)dans/, 'dance'],
  [/boxing|punch|shadow ?box|bag ?(work|rounds)|heavy bag|sæk|boks/, 'box'],
  [/swim|svøm|simning|freestyle/, 'swim'],
  [/rowing|row(ing)? machine|ergometer|roning/, 'rowing'],
  [/bike|biking|cycl|(^|\s)ride|spinning|cykel|cykl|bicycl/, 'cycle'],
  [/hike|hiking|vandr|trek/, 'hike'],
  [/rope jump|jump rope|rope ?jumping|sjip|hopprep/, 'ropeJump'],
  [/sprint|(^|[\s-])(run|jog)|løb|strides|skipping/, 'run'],
  [/walk(?!ing[\s,]*lunge)|(^|\s)gå(\s|$)|gåtur|promenad|heel ?to ?toe|march/, 'walk'],
  [/on court|court ?play/, 'racket'],
  [/team ?practice/, 'kick'],
  // Mave og core
  [/dead ?bug/, 'deadBug'],
  [/side ?(bridge|plank)|sideplank/, 'sidePlank'],
  [/plank|planke/, 'plank'],
  [/mountain/, 'mountainClimber'],
  [/burpee/, 'burpee'],
  [/russian|twist/, 'russianTwist'],
  [/leg raise|knee raise|toes to bar|benløft/, 'legRaise'],
  [/sit-?up|crunch|mavebøj/, 'crunch'],
  [/superman|back extension|hyperextension|rygløft/, 'superman'],
  // Bevægelighed
  [/child/, 'childsPose'],
  [/cat stretch|cat-cow|cat cow|(^|\s)cat(\s|$)/, 'catCow'],
  [/downward|down dog|hund/, 'downwardDog'],
  [/hamstring stretch|toe touch|forward fold/, 'hamstringStretch'],
  [/stretch|hip flexor|world'?s greatest|udstræk|stræk|yoga|mobility/, 'stretch'],
  // Ben og hofter
  [/hip thrust/, 'hipThrust'],
  [/bridge|glute|bækkenløft/, 'bridge'],
  [/romanian|stiff|rdl|good ?morning|nordic|glute ham/, 'rdl'],
  [/deadlift|dødløft|marklyft|clean|snatch/, 'deadlift'],
  [/swing/, 'swing'],
  [/thruster|wall ball/, 'thruster'],
  [/slam/, 'slam'],
  [/box jump|jump|hop|bound|plyo|spring/, 'jump'],
  [/step ?up|step-up|trin/, 'stepUp'],
  [/split squat|bulgarian/, 'splitSquat'],
  [/lunge|udfald|utfall/, 'lunge'],
  [/goblet|chair|stol/, 'gobletSquat'],
  [/leg press|benpres|benpress/, 'legPress'],
  [/leg curl|hamstring curl|lårcurl/, 'legCurl'],
  [/calf|tåhæv|tåhäv|vadpress/, 'calfRaise'],
  [/squat|knæbøj|knäböj|single.?leg stand|balance/, 'squat'],
  // Overkrop
  [/pull-?up|chin-?up|pullup|chinup|(^|\s)hang(\s|$)|pull ups/, 'pullup'],
  [/pulldown|lat pull/, 'latPulldown'],
  [/face pull|rear delt|reverse fly|external rotation/, 'facePull'],
  [/seated.*row|cable row|band row|låring/, 'cableRow'],
  [/row|roning/, 'row'],
  [/push-?up|pushup|armstræk|armhävning|dip/, 'pushup'],
  [/overhead (triceps|extension)|french press|skull/, 'overheadTriceps'],
  [/pushdown|triceps|tricep|kickback/, 'triceps'],
  [/curl/, 'curl'],
  [/incline/, 'inclinePress'],
  [/bench|press.*chest|chest press|bænkpres|bänkpress|fly/, 'benchPress'],
  [/lateral raise|side raise|front raise|sideløft/, 'lateralRaise'],
  [/shoulder press|overhead press|military|push press|skulderpres|axelpress|arnold/, 'overheadPress'],
  [/shrug/, 'calfRaise'],
];

const BY_MUSCLE: Record<string, MotionId> = {
  abdominals: 'crunch',
  abductors: 'lunge',
  adductors: 'lunge',
  biceps: 'curl',
  calves: 'calfRaise',
  chest: 'benchPress',
  forearms: 'curl',
  glutes: 'bridge',
  hamstrings: 'rdl',
  lats: 'latPulldown',
  'lower back': 'superman',
  'middle back': 'row',
  neck: 'stretch',
  quadriceps: 'squat',
  shoulders: 'overheadPress',
  traps: 'row',
  triceps: 'triceps',
};

const BY_CATEGORY: Record<string, MotionId> = {
  stretching: 'stretch',
  cardio: 'run',
  plyometrics: 'jump',
  'olympic weightlifting': 'deadlift',
  powerlifting: 'deadlift',
  strongman: 'deadlift',
};

/** Sportsgren (id fra profilen) → figur. */
export const SPORT_MOTION: Record<string, MotionId> = {
  strength: 'squat',
  running: 'run',
  cycling: 'cycle',
  swimming: 'swim',
  boxing: 'box',
  football: 'kick',
  yoga: 'downwardDog',
  walking: 'walk',
  crossfit: 'swing',
  padel: 'racket',
  tennis: 'serve',
  badminton: 'racket',
  basketball: 'shoot',
  handball: 'throwBall',
  volleyball: 'volley',
  golf: 'golf',
  dance: 'dance',
  hiking: 'hike',
};

export interface MotionInput {
  /** Det viste navn (på brugerens sprog). */
  name: string;
  /** Engelsk navn (fra biblioteket eller planen). */
  en?: string | null;
  primary?: readonly string[];
  category?: string | null;
  /** Brugerens sport – bruges til generelle pas som "Holdtræning eller kamp". */
  sport?: string | null;
}

/** Bevægelsen for en øvelse. Ukendt styrkeøvelse → knæbøj, så der altid er en figur. */
export function motionFor(input: MotionInput): MotionId {
  const text = `${input.en ?? ''} ${input.name}`.toLowerCase();
  if (input.sport && /on court|court ?play|team ?practice|(^|\s)match/.test(text)) return sportMotion(input.sport);
  for (const [re, id] of RULES) if (re.test(text)) return id;
  for (const m of input.primary ?? []) {
    const id = BY_MUSCLE[m];
    if (id) return id;
  }
  const byCat = input.category ? BY_CATEGORY[input.category] : undefined;
  return byCat ?? 'squat';
}

export function sportMotion(sport: string): MotionId {
  return SPORT_MOTION[sport] ?? 'walk';
}
