import { DEFAULT_SETTINGS, MAX_REMINDERS, minusMinutes, parseSettings, planReminders, toExpoWeekday, type ReminderInput } from './plan';

const texts: ReminderInput['texts'] = {
  vitaminTitle: 'Vitaminer',
  vitaminBody: (n) => `Tag ${n}`,
  waterTitle: 'Vand',
  waterToday: (g, goal) => `${g} af ${goal} glas`,
  waterGeneric: (goal) => `Mål ${goal} glas`,
  trainingTitle: 'Træning',
  trainingBody: (s) => (s ? `I dag: ${s}` : 'Tid til træning'),
  mealTitle: (slot) => slot,
  mealBody: (dish) => dish,
  customTitle: 'Husk',
};

const base = (over: Partial<ReminderInput> = {}): ReminderInput => ({
  settings: DEFAULT_SETTINGS,
  now: new Date(2026, 11, 10, 12, 0),
  vitamins: [],
  water: { glassesToday: 2, goalGlasses: 8 },
  trainingDays: [],
  nextSession: null,
  meals: [],
  texts,
  ...over,
});

describe('påmindelser', () => {
  it('intet er slået til som standard', () => {
    expect(planReminders(base({ vitamins: [{ name: 'D', time: 'morning' }], trainingDays: [0] }))).toEqual([]);
  });

  it('vitaminer samles pr. klokkeslæt', () => {
    const r = planReminders(
      base({
        settings: { ...DEFAULT_SETTINGS, vitamins: true },
        vitamins: [
          { name: 'D-vitamin', time: 'morning', clock: '08:00' },
          { name: 'Kreatin', time: 'morning' },
          { name: 'Magnesium', time: 'evening', clock: '21:30' },
        ],
      }),
    );
    expect(r.map((x) => [x.id, x.body])).toEqual([
      ['vitamin-08:00', 'Tag D-vitamin, Kreatin'],
      ['vitamin-21:30', 'Tag Magnesium'],
    ]);
    expect(r[1].trigger).toEqual({ kind: 'daily', hour: 21, minute: 30 });
  });

  it('vand i dag viser antal glas, kun for tider der ikke er passeret', () => {
    const r = planReminders(base({ settings: { ...DEFAULT_SETTINGS, water: { on: true, times: ['10:00', '14:00'] } } }));
    const today = r.filter((x) => x.id.startsWith('water-today'));
    expect(today.map((x) => x.id)).toEqual(['water-today-14:00']);
    expect(today[0].body).toBe('2 af 8 glas');
    expect(r.filter((x) => !x.id.startsWith('water-today'))).toHaveLength(12);
  });

  it('ingen vand-påmindelse i dag, når målet er nået', () => {
    const r = planReminders(base({ settings: { ...DEFAULT_SETTINGS, water: { on: true, times: ['18:00'] } }, water: { glassesToday: 8, goalGlasses: 8 } }));
    expect(r.some((x) => x.id.startsWith('water-today'))).toBe(false);
  });

  it('træning på de valgte ugedage', () => {
    const r = planReminders(base({ settings: { ...DEFAULT_SETTINGS, training: { on: true, time: '17:00' } }, trainingDays: [0, 3], nextSession: 'Push' }));
    expect(r.map((x) => x.trigger)).toEqual([
      { kind: 'weekly', weekday: 0, hour: 17, minute: 0 },
      { kind: 'weekly', weekday: 3, hour: 17, minute: 0 },
    ]);
    expect(r[0].body).toBe('I dag: Push');
  });

  it('måltider kan komme før tid', () => {
    const r = planReminders(
      base({ settings: { ...DEFAULT_SETTINGS, meals: { on: true, minutesBefore: 15 } }, meals: [{ slot: 'Frokost', time: '12:00', dish: 'Kylling' }, { slot: 'Snack', dish: 'Æble' }] }),
    );
    expect(r).toHaveLength(1);
    expect(r[0].trigger).toEqual({ kind: 'daily', hour: 11, minute: 45 });
  });

  it('egne påmindelser: hver dag eller valgte dage', () => {
    const r = planReminders(
      base({
        settings: {
          ...DEFAULT_SETTINGS,
          custom: [
            { id: 'a', text: 'Stræk ud', time: '17:30', days: [] },
            { id: 'b', text: 'Cykeltur', time: '09:00', days: [5, 6] },
          ],
        },
      }),
    );
    expect(r.map((x) => x.id)).toEqual(['custom-a', 'custom-b-5', 'custom-b-6']);
  });

  it('aldrig flere end iOS tillader', () => {
    const custom = Array.from({ length: 10 }, (_, i) => ({ id: String(i), text: 'x', time: '10:00', days: [0, 1, 2, 3, 4, 5] }));
    const r = planReminders(base({ settings: { ...DEFAULT_SETTINGS, custom, water: { on: true, times: ['09:00', '13:00', '17:00'] } } }));
    expect(r.length).toBeLessThanOrEqual(MAX_REMINDERS);
  });

  it('hjælpere', () => {
    expect(minusMinutes('12:10', 15)).toBe('11:55');
    expect(minusMinutes('00:10', 30)).toBe('00:00');
    expect(toExpoWeekday(0)).toBe(2); // mandag
    expect(toExpoWeekday(6)).toBe(1); // søndag
    expect(parseSettings('ødelagt')).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings(JSON.stringify({ water: { on: true, times: ['25:00'] } })).water.times).toEqual(DEFAULT_SETTINGS.water.times);
  });
});
