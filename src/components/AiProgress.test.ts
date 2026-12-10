jest.mock('@/hooks/useReducedMotion', () => ({ useReducedMotion: () => true }));

import { aiStage } from './AiProgress';

describe('aiStage', () => {
  it('teksten skifter, mens man venter', () => {
    expect(aiStage(0)).toBe('send');
    expect(aiStage(3)).toBe('read');
    expect(aiStage(6)).toBe('think');
    expect(aiStage(12)).toBe('write');
    expect(aiStage(40)).toBe('slow');
  });
});
