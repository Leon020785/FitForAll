import { buildFoodLogInstruction } from './food-log-chat';
import { getReplyLanguage, setReplyLanguage } from './language';

describe('svarsprog', () => {
  afterEach(() => setReplyLanguage('dansk'));

  it('er dansk som standard', () => {
    expect(getReplyLanguage()).toBe('dansk');
  });

  it('coachen bliver bedt om at svare på brugerens sprog', () => {
    setReplyLanguage('svenska');
    expect(buildFoodLogInstruction([], 2000)).toContain('brugeren på svenska');
  });
});
