
describe('egen øvelse', () => {
  const { addCustomExercise, finishActive: finish } = jest.requireActual('./active') as typeof import('./active');
  const base = { planDayId: 'd1', dayName: 'Ben', startedAt: 0, exercises: [] };

  it('tilføjer en øvelse med sæt og gentagelser', () => {
    const a = addCustomExercise(base, { name: '  Mavebøjninger ', timed: false, sets: 3 })!;
    expect(a.exercises).toHaveLength(1);
    expect(a.exercises[0].name).toBe('Mavebøjninger');
    expect(a.exercises[0].sets).toHaveLength(3);
    // Kropsvægt uden kg gemmes som 0 kg.
    a.exercises[0].sets[0] = { reps: '20', kg: '', done: true };
    expect(finish(a, 60_000)?.exercises[0]).toEqual({ name: 'Mavebøjninger', sets: [{ reps: 20, kg: 0 }] });
  });

  it('tilføjer en tidsøvelse', () => {
    const a = addCustomExercise(base, { name: 'Planke', timed: true, sets: 2, minutes: 1 })!;
    expect(a.exercises[0].timed).toBe(true);
    expect(a.exercises[0].targetReps).toBe('1 min');
  });

  it('kræver et navn', () => {
    expect(addCustomExercise(base, { name: '   ', timed: false, sets: 3 })).toBeNull();
  });
});
