import { computeBadges, computeStreak } from './streak';

describe('computeStreak', () => {
  it('tæller dage i træk til og med i dag', () => {
    expect(computeStreak(['2026-12-01', '2026-12-02', '2026-12-03'], '2026-12-03')).toBe(3);
  });
  it('stimen holder, selvom i dag ikke er logget endnu', () => {
    expect(computeStreak(['2026-12-01', '2026-12-02'], '2026-12-03')).toBe(2);
  });
  it('et hul bryder stimen', () => {
    expect(computeStreak(['2026-11-30', '2026-12-02', '2026-12-03'], '2026-12-03')).toBe(2);
    expect(computeStreak(['2026-12-01'], '2026-12-03')).toBe(0);
    expect(computeStreak([], '2026-12-03')).toBe(0);
  });
  it('går hen over månedsskift', () => {
    expect(computeStreak(['2026-11-30', '2026-12-01'], '2026-12-01')).toBe(2);
  });
});

describe('computeBadges', () => {
  it('giver kun badges for det, der er opnået', () => {
    const b = computeBadges({ workoutCount: 3, streak: 7, hasRecord: false });
    expect(b.filter((x) => x.earned).map((x) => x.id)).toEqual(['firstWorkout', 'streak7']);
  });
});
