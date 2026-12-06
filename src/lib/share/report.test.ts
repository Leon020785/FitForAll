import type { WorkoutEntry } from '../training/training';
import { decodeShareCode, encodeShareCode } from './code';
import { buildReport, readReportPayload, type ReportInput } from './report';

const workout = (date: string, name: string, type: WorkoutEntry['type'], minutes: number, kcal: number | null): WorkoutEntry => ({
  id: date + name,
  date,
  time: '18:00',
  name,
  type,
  minutes,
  met: 5,
  kcal,
  source: 'plan',
  planDayId: null,
  exercises: name === 'Push' ? [{ name: 'Bænkpres', sets: [{ reps: 8, kg: 60 }, { reps: 8, kg: 62.5 }] }] : [],
});

const input: ReportInput = {
  clientId: 'abc123',
  name: 'Sara',
  today: '2026-12-06',
  days: 7,
  parts: ['training', 'activity', 'trips', 'body', 'food', 'goal'],
  sports: ['strength', 'running'],
  planName: 'Overkrop/underkrop',
  workouts: [workout('2026-12-01', 'Push', 'strength', 55, 300), workout('2026-12-03', 'Løbetur 5,20 km', 'cardio', 28, 320)],
  trips: [{ date: '2026-12-03', kind: 'run', distanceM: 5200, movingSec: 1680, climbM: 12 }],
  records: [{ key: 'run5k', value: 1610, unit: 'seconds', date: '2026-12-03' }],
  body: { weightKg: 64, ageYears: 29, heightCm: 168, sex: 'female' },
  foodDays: [{ date: '2026-12-05', kcal: 1950, proteinG: 110 }],
  goal: { kind: 'run', target: 15, done: 5.2 },
};

describe('klientrapport', () => {
  it('tager kun de valgte dele med', () => {
    const r = buildReport({ ...input, parts: ['activity'] });
    expect(r.activity).toEqual({ activeDays: 2, minutes: 83, kcal: 620, sessions: 2, byType: { strength: 55, cardio: 28 } });
    expect(r.training).toBeUndefined();
    expect(r.body).toBeUndefined();
    expect(r.food).toBeUndefined();
    expect(r.trips).toBeUndefined();
  });

  it('kommer helt igennem en kode og læses ens', () => {
    const r = buildReport(input);
    const decoded = decodeShareCode(encodeShareCode('report', r));
    const back = readReportPayload(decoded.ok ? decoded.data : null);
    expect(back).toEqual(r);
    expect(back?.training?.workouts[0].exercises?.[0].sets).toEqual([
      [8, 60],
      [8, 62.5],
    ]);
  });

  it('renser ugyldige data', () => {
    expect(readReportPayload({ name: 'x' })).toBeNull();
    const r = readReportPayload({
      clientId: 'abc123',
      createdDate: '2026-12-06',
      days: 7,
      parts: ['training', 'hack'],
      body: { weightKg: 9999, ageYears: 30, heightCm: 170 },
      trips: { list: [{ date: 'i går', kind: 'run', distanceM: 5 }], records: [] },
    });
    expect(r?.parts).toEqual(['training']);
    expect(r?.body).toBeUndefined();
    expect(r?.trips?.list).toEqual([]);
  });
});
