import { planFromTemplate, TEMPLATE_IDS, type TemplateText } from '../training/plan';
import { da } from '../../i18n/strings/da';
import {
  ALIASES,
  allExercises,
  exerciseImage,
  findExercise,
  getExercise,
  resolveExercise,
  TEMPLATE_REFS,
  tokens,
  videoSearchUrl,
} from './library';

describe('øvelsesbibliotek', () => {
  it('indlæser datasættet med to billeder pr. øvelse', () => {
    expect(allExercises().length).toBeGreaterThan(800);
    expect(getExercise('Leg_Press')?.primary).toEqual(['quadriceps']);
  });

  it('alle faste koblinger findes i biblioteket', () => {
    for (const ref of [...Object.values(TEMPLATE_REFS), ...Object.values(ALIASES)]) {
      if (ref) expect(getExercise(ref)).not.toBeNull();
    }
  });

  it('laver ord ud af et navn', () => {
    expect(tokens('Pull-Ups')).toEqual(['pullup']);
    expect(tokens('Seated Cable Rows')).toEqual(['seated', 'cable', 'row']);
  });

  it('finder øvelser ud fra engelske navne', () => {
    expect(findExercise('Barbell Bench Press')?.id).toBe('Barbell_Bench_Press_-_Medium_Grip');
    expect(findExercise('Leg Press')?.id).toBe('Leg_Press');
    expect(findExercise('Lat Pulldown')?.id).toBe('Wide-Grip_Lat_Pulldown');
    expect(findExercise('Pull-ups')?.id).toBe('Pullups');
  });

  it('viser hellere ingenting end noget forkert', () => {
    expect(findExercise('Bænkpres')).toBeNull();
    expect(findExercise('')).toBeNull();
    expect(findExercise('Underwater basket weaving')).toBeNull();
  });

  it('bruger fast kobling før navn', () => {
    expect(resolveExercise({ name: 'Bænkpres', ref: 'Barbell_Bench_Press_-_Medium_Grip' })?.id).toBe(
      'Barbell_Bench_Press_-_Medium_Grip',
    );
    expect(resolveExercise({ name: 'Benpres', en: 'Leg Press' })?.id).toBe('Leg_Press');
  });

  it('skabeloner får koblinger til biblioteket', () => {
    const plan = planFromTemplate(TEMPLATE_IDS[0], da.templateText as TemplateText);
    expect(plan?.days[0].exercises.some((e) => e.ref)).toBe(true);
  });

  it('laver billed- og søgelinks', () => {
    expect(exerciseImage('Leg_Press', 1)).toBe(
      'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/Leg_Press/1.jpg',
    );
    expect(videoSearchUrl('Leg Press')).toContain('youtube.com/results?search_query=Leg%20Press');
  });
});
