import { MOTIONS } from './poses';
import { motionFor, SPORT_MOTION, sportMotion } from './motion-for';
import { en } from '@/i18n/strings/en';

const cases: [string, string][] = [
  ['Barbell Deadlift', 'deadlift'],
  ['Romanian Deadlift', 'rdl'],
  ['Barbell Squat', 'squat'],
  ['Barbell Bench Press - Medium Grip', 'benchPress'],
  ['Incline Dumbbell Press', 'inclinePress'],
  ['Alternate Incline Dumbbell Curl', 'curl'],
  ['Pullups', 'pullup'],
  ['Wide-Grip Lat Pulldown', 'latPulldown'],
  ['Seated Cable Rows', 'cableRow'],
  ['Bent Over Barbell Row', 'row'],
  ['Pushups', 'pushup'],
  ['Plank', 'plank'],
  ['Crunches', 'crunch'],
  ['Barbell Walking Lunge', 'lunge'],
  ['Farmer\'s Walk', 'walk'],
  ['Easy run', 'run'],
  ['Shadow swings', 'racket'],
  ['Round of golf (walking)', 'golf'],
  ['Rope Jumping', 'ropeJump'],
  ['Heavy bag rounds', 'box'],
  ['Box Jump (Multiple Response)', 'jump'],
];

describe('motionFor', () => {
  it('finder den rigtige figur ud fra navnet', () => {
    const wrong = cases.filter(([n, m]) => motionFor({ name: '', en: n }) !== m).map(([n]) => n);
    expect(wrong).toEqual([]);
  });

  it('bruger musklerne, når navnet ikke siger noget', () => {
    expect(motionFor({ name: 'Board', primary: ['hamstrings'] })).toBe('rdl');
  });

  it('bruger sporten til generelle pas', () => {
    expect(motionFor({ name: '', en: 'Team practice or match', sport: 'basketball' })).toBe('shoot');
    expect(motionFor({ name: '', en: 'Play on court', sport: 'tennis' })).toBe('serve');
  });

  it('giver hver skabelonøvelse en figur, der findes', () => {
    const ids = Object.values(en.templateText.exercises as Record<string, string>).map((n) => motionFor({ name: n }));
    expect(ids.every((id) => id in MOTIONS)).toBe(true);
  });

  it('har en figur til alle sportsgrene', () => {
    expect(Object.values(SPORT_MOTION).every((id) => id in MOTIONS)).toBe(true);
    expect(sportMotion('ukendt')).toBe('walk');
  });
});
