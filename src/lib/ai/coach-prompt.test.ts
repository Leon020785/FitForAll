import { buildCoachSystemPrompt } from './coach-prompt';

describe('coachen og unge under 18', () => {
  const diet = { diet: 'omnivore' as const, excludedFoods: [] };
  const build = (ageYears: number) =>
    buildCoachSystemPrompt({ body: { sex: 'female', ageYears, heightCm: 160, weightKg: 50 }, activity: 'moderate', diet, detailLevel: 'simple' });

  it('giver børneregler og ingen kalorietal under 18', () => {
    const p = build(14);
    expect(p).toContain('under 18 år');
    expect(p).not.toContain('Ligevægtsindtag');
  });

  it('giver kalorietal til voksne', () => {
    const p = build(30);
    expect(p).toContain('Ligevægtsindtag');
    expect(p).not.toContain('under 18 år');
  });
});
