import { goalsFor, guideSteps, parseGuideState, type GuideSignals } from './guide';

const none: GuideSignals = {
  ageYears: 30,
  profileOk: false,
  hasSport: false,
  hasWeekGoal: false,
  hasTrainingPlan: false,
  hasWorkout: false,
  hasTrip: false,
  hasAi: false,
  hasMealPlan: false,
  hasFoodToday: false,
};

describe('guide', () => {
  it('viser altid 3 skridt', () => {
    for (const goal of ['fit', 'strong', 'endurance', 'food', 'lose'] as const) {
      expect(guideSteps(goal, none)).toHaveLength(3);
      expect(guideSteps(goal, { ...none, ageYears: 12 })).toHaveLength(3);
    }
  });

  it('løbe længere: sport, ugemål og første tur', () => {
    expect(guideSteps('endurance', none).map((s) => s.step)).toEqual(['sport', 'weekGoal', 'trip']);
  });

  it('krydser skridt af, når appen kan se de er gjort', () => {
    const steps = guideSteps('strong', { ...none, profileOk: true, hasTrainingPlan: true });
    expect(steps.map((s) => s.done)).toEqual([true, true, false]);
  });

  it('under 15: ingen AI- eller kostplan-skridt', () => {
    const steps = guideSteps('food', { ...none, ageYears: 13 }).map((s) => s.step);
    expect(steps).not.toContain('ai');
    expect(steps).not.toContain('mealPlan');
  });

  it('"Tabe mig" kun for voksne', () => {
    expect(goalsFor(17)).not.toContain('lose');
    expect(goalsFor(null)).not.toContain('lose');
    expect(goalsFor(18)).toContain('lose');
  });

  it('læser gemt valg sikkert', () => {
    expect(parseGuideState('{"goal":"fit","hidden":false}')).toEqual({ goal: 'fit', hidden: false });
    expect(parseGuideState('{"goal":"x"}')).toEqual({ goal: null, hidden: false });
    expect(parseGuideState('ikke json')).toEqual({ goal: null, hidden: false });
    expect(parseGuideState(null)).toEqual({ goal: null, hidden: false });
  });
});
