import { da } from '../../i18n/strings/da';
import {
  describeSets,
  doneSets,
  finishActive,
  formatClock,
  lastSetsByExercise,
  parseActive,
  startActive,
} from './active';
import { planFromTemplate } from './plan';
import { buildReport, findRecords } from './report';
import type { WorkoutEntry } from './training';

const entry = (date: string, minutes: number, kg: number | null, planDayId: string | null = null): WorkoutEntry => ({
  id: `${date}-${minutes}`,
  date,
  time: '07:00',
  name: 'Push',
  type: 'strength',
  minutes,
  met: 5,
  kcal: 200,
  source: planDayId ? 'plan' : 'ai',
  planDayId,
  exercises: kg === null ? [] : [{ name: 'Bænkpres', sets: [{ reps: 8, kg }, { reps: 8, kg }] }],
});

describe('igangværende træning', () => {
  const push = planFromTemplate('ppl', da.templateText)!.days[0];
  const last = lastSetsByExercise([entry('2026-12-01', 50, 75), entry('2026-12-03', 55, 80)]);

  it('foreslår mere vægt, når alle sæt ramte toppen af intervallet sidst, og viser "sidst"', () => {
    const active = startActive(push, last, 0);
    const bench = active.exercises[0];
    expect(bench.last).toBe('2×8 · 80 kg');
    expect(bench.sets).toHaveLength(4);
    // Sidst 2×8 med 80 kg i et 6–8-interval → ca. 5 % op (85 kg) og ned i bunden af intervallet.
    expect(bench.sets[0]).toEqual({ reps: '6', kg: '85', done: false });
    expect(bench.lastSets).toHaveLength(2);
    expect(active.exercises[1].last).toBeUndefined();
  });

  it('gemmer kun afkrydsede sæt med varighed', () => {
    const active = startActive(push, last, 0);
    active.exercises[0].sets[0].done = true;
    active.exercises[0].sets[1] = { reps: '6', kg: '82,5', done: true };
    expect(doneSets(active)).toEqual({ done: 2, total: active.exercises.reduce((s, e) => s + e.sets.length, 0) });
    const workout = finishActive(active, 47 * 60000)!;
    expect(workout.minutes).toBe(47);
    expect(workout.exercises).toEqual([{ name: 'Bænkpres', sets: [{ reps: 6, kg: 85 }, { reps: 6, kg: 82.5 }] }]);
  });

  it('ingen afkrydsede sæt giver null', () => {
    expect(finishActive(startActive(push, new Map(), 0), 60000)).toBeNull();
  });

  it('ur og gemt tilstand', () => {
    expect(formatClock(65000)).toBe('01:05');
    expect(formatClock(3725000)).toBe('1:02:05');
    const active = startActive(push, last, 5);
    expect(parseActive(JSON.stringify(active))).toEqual(active);
    expect(parseActive('{x')).toBeNull();
    expect(describeSets([{ reps: 10, kg: 0 }])).toBe('1×10');
  });
});

describe('rapport', () => {
  const plan = planFromTemplate('upper-lower', da.templateText)!;
  const entries = [
    entry('2026-12-01', 50, 75, 'upper'),
    entry('2026-12-02', 40, null),
    entry('2026-12-04', 60, 80, 'lower'),
  ];
  const report = buildReport(entries, plan, '2026-12-01', '2026-12-14');

  it('tæller træninger, tid og plan', () => {
    expect(report.count).toBe(3);
    expect(report.totalMinutes).toBe(150);
    expect(report.avgMinutes).toBe(50);
    expect(report.planned).toBe(8);
    expect(report.plannedDone).toBe(2);
    expect(report.volume).toBe(75 * 16 + 80 * 16);
  });

  it('viser fremgang pr. øvelse', () => {
    expect(report.progress).toEqual([{ name: 'Bænkpres', firstKg: 75, lastKg: 80, diff: 5, sessions: 2 }]);
  });

  it('har de sidste 7 dage', () => {
    expect(report.lastSevenDays).toHaveLength(7);
    expect(report.lastSevenDays[6].date).toBe('2026-12-14');
  });

  it('tom periode og ingen plan', () => {
    const empty = buildReport([], null, '2026-12-01', '2026-12-07');
    expect(empty.avgMinutes).toBe(0);
    expect(empty.planned).toBeNull();
  });
});

describe('findRecords', () => {
  const history = [entry('2026-12-01', 50, 75), entry('2026-12-03', 50, 80)];
  it('finder en ny rekord over det tidligere bedste', () => {
    const workout = { name: 'Push', type: 'strength' as const, minutes: 50, met: 5, exercises: [{ name: 'bænkpres', sets: [{ reps: 5, kg: 85 }] }] };
    expect(findRecords(workout, history)).toEqual([{ name: 'bænkpres', kg: 85, previousKg: 80 }]);
  });
  it('samme vægt eller ny øvelse er ikke en rekord', () => {
    const workout = {
      name: 'Push', type: 'strength' as const, minutes: 50, met: 5,
      exercises: [{ name: 'Bænkpres', sets: [{ reps: 8, kg: 80 }] }, { name: 'Dips', sets: [{ reps: 8, kg: 20 }] }],
    };
    expect(findRecords(workout, history)).toEqual([]);
  });
});
