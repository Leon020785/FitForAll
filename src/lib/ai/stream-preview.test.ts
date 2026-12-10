import { mealSlotsSoFar, trainingDaysSoFar, visibleStreamText } from './stream-preview';

describe('visibleStreamText', () => {
  it('skjuler færdige og halve mærker', () => {
    expect(visibleStreamText('Godt! [[supplement:D-vitamin|10 µg|morning]] Mere')).toBe('Godt!  Mere');
    expect(visibleStreamText('Prøv det her [[supp')).toBe('Prøv det her');
    expect(visibleStreamText('Hej [')).toBe('Hej');
  });
});

describe('mealSlotsSoFar', () => {
  it('finder måltiderne i rækkefølge', () => {
    expect(mealSlotsSoFar('{"meals":[{"slot":"breakfast","options":[]},{"slot": "lunch"')).toEqual(['breakfast', 'lunch']);
    expect(mealSlotsSoFar('{"slot":"ukendt"}')).toEqual([]);
  });
});

describe('trainingDaysSoFar', () => {
  it('tæller dagene', () => {
    expect(trainingDaysSoFar('{"days":[{"exercises":[]},{"exercises":[')).toBe(2);
  });
});
