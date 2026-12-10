import type { ImageContentPosition } from 'expo-image';

import type { ActivityKind } from '@/lib/gps/track';
import type { Sport } from '@/lib/sports';
import { dayCategory, type DayCategory } from '@/lib/training/day-category';

/**
 * Fotos i appen. Alle er fra Unsplash under Unsplash-licensen (gratis, også kommercielt).
 * Fotografer: assets/images/{training,sport,food,onboarding}/CREDITS.md
 */
export type Photo = { source: number; position: ImageContentPosition };

const center: ImageContentPosition = { top: '50%', left: '50%' };

/** Styrketræning. Skiftes på tur, så hvert pas får sit eget billede. */
export const TRAINING_PHOTOS: Photo[] = [
  { source: require('../../assets/images/training/styrke-kvinde.jpg'), position: { top: '28%', left: '50%' } },
  { source: require('../../assets/images/training/gym.jpg'), position: { top: '50%', left: '42%' } },
  { source: require('../../assets/images/training/styrke-mand.jpg'), position: { top: '30%', left: '50%' } },
];

const SPORT_PHOTOS: Partial<Record<Sport, Photo>> = {
  running: { source: require('../../assets/images/onboarding/loeb.jpg'), position: { top: '25%', left: '50%' } },
  cycling: { source: require('../../assets/images/sport/cykling.jpg'), position: { top: '40%', left: '60%' } },
  swimming: { source: require('../../assets/images/sport/svoemning.jpg'), position: center },
  boxing: { source: require('../../assets/images/sport/boksning.jpg'), position: { top: '40%', left: '50%' } },
  football: { source: require('../../assets/images/sport/fodbold.jpg'), position: { top: '60%', left: '45%' } },
  yoga: { source: require('../../assets/images/sport/yoga.jpg'), position: { top: '45%', left: '50%' } },
  walking: { source: require('../../assets/images/sport/aeldre-gaatur.jpg'), position: { top: '45%', left: '50%' } },
  crossfit: { source: require('../../assets/images/sport/crossfit.jpg'), position: center },
  padel: { source: require('../../assets/images/sport/padel.jpg'), position: { top: '45%', left: '50%' } },
  tennis: { source: require('../../assets/images/sport/tennis.jpg'), position: { top: '40%', left: '50%' } },
  basketball: { source: require('../../assets/images/sport/basketball.jpg'), position: { top: '50%', left: '40%' } },
  handball: { source: require('../../assets/images/sport/handbold.jpg'), position: { top: '40%', left: '60%' } },
  badminton: { source: require('../../assets/images/sport/badminton.jpg'), position: { top: '35%', left: '65%' } },
  volleyball: { source: require('../../assets/images/sport/volleyball.jpg'), position: { top: '45%', left: '35%' } },
  golf: { source: require('../../assets/images/sport/golf.jpg'), position: { top: '40%', left: '45%' } },
  dance: { source: require('../../assets/images/sport/dans.jpg'), position: { top: '50%', left: '60%' } },
  hiking: { source: require('../../assets/images/sport/vandring.jpg'), position: { top: '60%', left: '50%' } },
};

/** Ét foto pr. slags styrkepas – en mand og en kvinde, så alle kan se sig selv i appen. */
const img = (source: number, top = '45%', left = '50%'): Photo => ({ source, position: { top, left } as ImageContentPosition });
const DAY_PHOTOS: Record<DayCategory, { m: Photo; f: Photo }> = {
  push: {
    m: img(require('../../assets/images/training/push-m.jpg'), '45%', '45%'),
    f: img(require('../../assets/images/training/push-f.jpg'), '35%'),
  },
  pull: {
    m: img(require('../../assets/images/training/pull-m.jpg'), '30%'),
    f: img(require('../../assets/images/training/pull-f.jpg'), '40%', '55%'),
  },
  legs: {
    m: img(require('../../assets/images/training/ben-m.jpg'), '55%'),
    f: img(require('../../assets/images/training/ben-f.jpg'), '55%'),
  },
  upper: {
    m: img(require('../../assets/images/training/overkrop-m.jpg'), '35%', '45%'),
    f: img(require('../../assets/images/training/overkrop-f.jpg'), '35%'),
  },
  lower: {
    m: img(require('../../assets/images/training/underkrop-m.jpg'), '45%'),
    f: img(require('../../assets/images/training/underkrop-f.jpg'), '50%', '45%'),
  },
};

/** Helkrop/almindelig styrke: kvinde til kvinder, mand til mænd. */
const STRENGTH_BY_SEX = {
  m: TRAINING_PHOTOS[2],
  f: TRAINING_PHOTOS[0],
};

/** Fotos, der viser hvilken del af appen man er i: træner og klient (Coach). */
export const SECTION_PHOTOS = {
  trainer: { source: require('../../assets/images/coach/traener.jpg'), position: { top: '40%', left: '45%' } },
  client: { source: require('../../assets/images/coach/klient.jpg'), position: { top: '55%', left: '50%' } },
} satisfies Record<string, Photo>;

/** Roligt foto til brugere på 60 år eller ældre (gåtur), i stedet for hård gym-træning. */
const CALM_PHOTO = SPORT_PHOTOS.walking!;
export const SENIOR_AGE = 60;

const wrap = <T,>(list: T[], index: number) => list[((index % list.length) + list.length) % list.length];

export function trainingPhoto(index: number): Photo {
  return wrap(TRAINING_PHOTOS, index);
}

/**
 * Foto efter brugerens sport og alder. Styrke (eller ingen sport) skifter mellem gym-fotos.
 * 60+: rolige fotos til styrke, gang og CrossFit; yoga, svømning og cykling beholder deres eget.
 */
export function sportPhoto(sport: Sport | undefined, ageYears: number | null, index = 0): Photo {
  const senior = ageYears !== null && ageYears >= SENIOR_AGE;
  if (senior && (!sport || sport === 'strength' || sport === 'walking' || sport === 'crossfit' || sport === 'boxing')) {
    return CALM_PHOTO;
  }
  return (sport && SPORT_PHOTOS[sport]) || trainingPhoto(index);
}

/**
 * Ét foto pr. valgt sport (i brugerens rækkefølge), så man ser dem alle – fx både gym og løb.
 * Uden sport: et gym-foto.
 */
export function sportsPhotos(sports: readonly Sport[], ageYears: number | null): { sport: Sport | null; photo: Photo }[] {
  if (sports.length === 0) return [{ sport: null, photo: sportPhoto(undefined, ageYears, 0) }];
  return sports.map((sport, i) => ({ sport, photo: sportPhoto(sport, ageYears, i) }));
}

/**
 * Foto til et bestemt pas: sportens foto for sportsplaner (tennis, løb …),
 * ellers push/pull/ben/overkrop/underkrop – og helkrop skifter mellem gym-fotos.
 * 60+ får det rolige foto til styrke, som i sportPhoto.
 */
export function dayPhoto(
  day: { id: string; name: string; focus?: string },
  sport: Sport | undefined,
  ageYears: number | null,
  sex: 'male' | 'female' | null | undefined,
  index = 0,
): Photo {
  if (sport && sport !== 'strength') return sportPhoto(sport, ageYears, index);
  const senior = ageYears !== null && ageYears >= SENIOR_AGE;
  if (senior) return sportPhoto(sport, ageYears, index);
  const cat = dayCategory(day);
  // Uden angivet køn skifter vi mellem mand og kvinde fra pas til pas.
  const who = sex === 'female' ? 'f' : sex === 'male' ? 'm' : index % 2 === 0 ? 'f' : 'm';
  if (cat) return DAY_PHOTOS[cat][who];
  return STRENGTH_BY_SEX[who];
}

/**
 * Sund mad til Kost. Bevidst generelle billeder (blandet sund mad), så billedet aldrig
 * modsiger retten – fx laks ved havregrød. Skiftes på tur efter måltid.
 */
export const FOOD_PHOTOS: Photo[] = [
  { source: require('../../assets/images/food/mad-blandet.jpg'), position: { top: '45%', left: '50%' } },
  { source: require('../../assets/images/food/mad-bowls.jpg'), position: center },
  { source: require('../../assets/images/food/mad-groent.jpg'), position: center },
];

export function foodPhoto(index: number): Photo {
  return wrap(FOOD_PHOTOS, index);
}

/**
 * Et par billeder til et pas, der skifter roligt i baggrunden:
 * passets eget foto først, så et almindeligt styrkefoto af samme køn (eller sportens foto alene).
 */
export function dayPhotos(
  day: { id: string; name: string; focus?: string },
  sport: Sport | undefined,
  ageYears: number | null,
  sex: 'male' | 'female' | null | undefined,
  index = 0,
): Photo[] {
  const first = dayPhoto(day, sport, ageYears, sex, index);
  if (sport && sport !== 'strength') return [first];
  const who = sex === 'female' ? 'f' : sex === 'male' ? 'm' : index % 2 === 0 ? 'f' : 'm';
  const second = STRENGTH_BY_SEX[who] === first ? TRAINING_PHOTOS[1] : STRENGTH_BY_SEX[who];
  return [first, second];
}

/** GPS-skærmen (Optag tur): et rigtigt foto af aktiviteten – kvinde eller mand efter profilen. */
const GPS_PHOTOS: Record<ActivityKind, { m: Photo; f: Photo }> = {
  run: {
    m: img(require('../../assets/images/gps/loeb-m.jpg'), '45%'),
    f: SPORT_PHOTOS.running!,
  },
  ride: {
    m: SPORT_PHOTOS.cycling!,
    f: img(require('../../assets/images/gps/cykel-f.jpg'), '60%'),
  },
  walk: {
    m: img(require('../../assets/images/gps/gang-m.jpg'), '40%'),
    f: img(require('../../assets/images/gps/gang-f.jpg'), '60%'),
  },
};

/** Uden angivet køn skifter billedet roligt mellem en kvinde og en mand. */
export function gpsPhotos(kind: ActivityKind, sex: 'male' | 'female' | null): Photo[] {
  const p = GPS_PHOTOS[kind];
  if (sex === 'female') return [p.f];
  if (sex === 'male') return [p.m];
  return [p.f, p.m];
}
