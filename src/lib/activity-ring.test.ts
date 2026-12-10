import { activitySegments, dailyMinutesGoal, dailyStepGoal, minutesByType } from './activity-ring';

describe('activity-ring', () => {
  it('lægger minutter sammen pr. type', () => {
    expect(
      minutesByType([
        { type: 'strength', minutes: 40 },
        { type: 'cardio', minutes: 20 },
        { type: 'strength', minutes: 10 },
      ]),
    ).toEqual({ strength: 50, cardio: 20, sport: 0, other: 0 });
  });

  it('fylder ringen mod dagsmålet', () => {
    const segs = activitySegments({ strength: 10, cardio: 5, sport: 0, other: 0 }, 30);
    expect(segs.map((s) => s.type)).toEqual(['strength', 'cardio']);
    expect(segs[1].start).toBeCloseTo(10 / 30, 5);
    const last = activitySegments({ strength: 60, cardio: 30, sport: 0, other: 0 }, 30).at(-1)!;
    expect(last.start + last.length).toBeGreaterThan(0.98);
    expect(activitySegments({ strength: 0, cardio: 0, sport: 0, other: 0 }, 30)).toEqual([]);
  });

  it('har mål efter alder', () => {
    expect(dailyMinutesGoal(true)).toBe(60);
    expect(dailyMinutesGoal(false)).toBe(30);
    expect(dailyStepGoal(65)).toBe(7000);
    expect(dailyStepGoal(30)).toBe(8000);
  });
});
