import { buildTrainingInstruction, describeTraining, parseTrainingReply } from '../ai/training-chat';
import {
  rowToEntry,
  parseStoredTraining,
  parseWorkouts,
  serializeTraining,
  sumBurned,
  toWorkoutEntries,
  totalVolume,
  validateManualWorkout,
  workoutKcal,
} from './training';

describe('workoutKcal', () => {
  it('regner (MET − 1) × kg × timer, så hvilen ikke tælles to gange', () => {
    // Løb: MET 9,8, 80 kg, 30 min → 8,8 × 80 × 0,5 = 352
    expect(workoutKcal(9.8, 80, 30)).toBe(352);
    expect(workoutKcal(1, 80, 60)).toBe(0);
  });
});

describe('parseWorkouts', () => {
  it('læser kondition og styrke med sæt', () => {
    const w = parseWorkouts([
      { name: 'Løb', type: 'cardio', minutes: 30, met: 9.8, exercises: [] },
      { name: 'Bryst', type: 'strength', minutes: 45, met: 5, exercises: [{ name: 'Bænkpres', sets: [{ reps: 8, kg: 80 }, { reps: 0, kg: 80 }] }] },
    ]);
    expect(w).toHaveLength(2);
    expect(w![1].exercises[0].sets).toEqual([{ reps: 8, kg: 80 }]);
    expect(totalVolume(w![1].exercises)).toBe(640);
  });

  it('springer urealistiske værdier over og ukendt type bliver "other"', () => {
    expect(parseWorkouts([{ name: 'X', minutes: 30, met: 50 }])).toBeNull();
    expect(parseWorkouts([{ name: 'Gåtur', type: 'walk', minutes: 40, met: 3.5 }])![0].type).toBe('other');
    expect(parseWorkouts('nej')).toBeNull();
  });
});

describe('toWorkoutEntries', () => {
  it('beregner kcal med vægten, eller null uden vægt', () => {
    const w = parseWorkouts([{ name: 'Gåtur', minutes: 60, met: 3.5 }])!;
    expect(toWorkoutEntries(w, 70, 'ai')[0].kcal).toBe(175);
    expect(toWorkoutEntries(w, null, 'ai')[0].kcal).toBeNull();
  });
});

describe('validateManualWorkout', () => {
  it('bruger intensitet som MET', () => {
    expect(validateManualWorkout({ name: 'Svømning', minutes: '30', intensity: 'hard' })).toEqual({
      ok: true,
      workout: { name: 'Svømning', type: 'other', minutes: 30, met: 8, exercises: [] },
    });
  });
  it('afviser manglende navn og minutter', () => {
    expect(validateManualWorkout({ name: '', minutes: '30', intensity: 'light' })).toEqual({ ok: false, error: 'name' });
    expect(validateManualWorkout({ name: 'X', minutes: '0', intensity: 'light' })).toEqual({ ok: false, error: 'minutes' });
  });
});

describe('gem og indlæs', () => {
  const entries = toWorkoutEntries(parseWorkouts([{ name: 'Løb', type: 'cardio', minutes: 30, met: 9.8 }])!, 80, 'ai', new Date(2026, 11, 3, 7, 0));
  const day = { date: '2026-12-03', entries };

  it('giver samme dag tilbage', () => {
    expect(parseStoredTraining(serializeTraining(day), '2026-12-03')).toEqual(day);
    expect(entries[0].date).toBe('2026-12-03');
    expect(sumBurned(entries)).toEqual({ kcal: 352, minutes: 30 });
  });
  it('starter tom næste dag og tåler ødelagte data', () => {
    expect(parseStoredTraining(serializeTraining(day), '2026-12-04')).toEqual({ date: '2026-12-04', entries: [] });
    expect(parseStoredTraining('{x', '2026-12-03')).toBeNull();
  });
});

describe('træningschat', () => {
  it('instruktion nævner MET, billeder og ingen straf-træning', () => {
    const text = buildTrainingInstruction([], 80);
    expect(text).toContain('Compendium of Physical Activities');
    expect(text).toContain('billede');
    expect(text).toContain('straf');
  });
  it('læser svar med aktiviteter og almindelig tekst', () => {
    const r = parseTrainingReply('{"reply":"Flot!","workouts":[{"name":"Løb","type":"cardio","minutes":30,"met":9.8,"exercises":[]}]}');
    expect(r.reply).toBe('Flot!');
    expect(r.workouts).toHaveLength(1);
    expect(parseTrainingReply('Hvor længe løb du?')).toEqual({ reply: 'Hvor længe løb du?', workouts: null });
  });
  it('opsummerer dagens træning', () => {
    expect(describeTraining([])).toContain('ikke logget');
  });
});

describe('rowToEntry', () => {
  const row = {
    id: '1', date: '2026-12-03', time: '07:00', name: 'Bryst', type: 'strength', minutes: 45, met: 5,
    kcal: 240, source: 'plan', exercises: '[{"name":"Bænkpres","sets":[{"reps":8,"kg":80}]}]', plan_day: 'push',
  };
  it('læser en række fra databasen', () => {
    const e = rowToEntry(row)!;
    expect(e.planDayId).toBe('push');
    expect(e.exercises[0].sets[0]).toEqual({ reps: 8, kg: 80 });
  });
  it('tåler ødelagt JSON og ukendt kilde', () => {
    expect(rowToEntry({ ...row, exercises: '{x' })!.exercises).toEqual([]);
    expect(rowToEntry({ ...row, source: 'hack' })).toBeNull();
  });
});
