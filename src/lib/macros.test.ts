import { energyShares } from './macros';

describe('energyShares', () => {
  it('regner procent af energien', () => {
    // 25 g protein = 100 kcal, 50 g kulhydrat = 200 kcal, 11,1 g fedt ≈ 100 kcal
    expect(energyShares({ proteinG: 25, carbsG: 50, fatG: 100 / 9 })).toEqual({ protein: 25, carbs: 50, fat: 25 });
  });
  it('intet spist', () => {
    expect(energyShares({ proteinG: 0, carbsG: 0, fatG: 0 })).toBeNull();
  });
});
