import { addUsage, EMPTY_MONTH, estimateUsd, formatUsd, monthKey, parseMonth, parseUsage } from './usage';

describe('AI-forbrug', () => {
  it('læser tokens fra OpenAI og Anthropic', () => {
    expect(parseUsage('openai', { usage: { prompt_tokens: 3000, completion_tokens: 500 } })).toEqual({ input: 3000, output: 500 });
    expect(
      parseUsage('anthropic', { usage: { input_tokens: 2800, cache_read_input_tokens: 200, output_tokens: 500 } }),
    ).toEqual({ input: 3000, output: 500 });
    expect(parseUsage('openai', {})).toBeNull();
    expect(parseUsage('anthropic', { usage: { input_tokens: 'x' } })).toBeNull();
  });

  it('regner prisen ud fra listeprisen', () => {
    // 3.000 ind × $2/M + 500 ud × $10/M = $0,011
    expect(estimateUsd('claude-sonnet-5-5', { input: 3000, output: 500 })).toBeCloseTo(0.011, 6);
    expect(estimateUsd('ukendt-model', { input: 3000, output: 500 })).toBeNull();
  });

  it('lægger svar sammen for måneden og husker ukendte modeller', () => {
    let m = addUsage(EMPTY_MONTH, 'claude-haiku-5-5', { input: 1000, output: 1000 });
    m = addUsage(m, 'chat-latest', { input: 10, output: 10 });
    expect(m).toMatchObject({ replies: 2, input: 1010, output: 1010, unpriced: true });
    expect(m.usd).toBeCloseTo(0.0006, 6);
    expect(parseMonth(JSON.stringify(m))).toEqual(m);
    expect(parseMonth('ødelagt')).toEqual(EMPTY_MONTH);
  });

  it('formaterer dollar pænt og viser aldrig små beløb som gratis', () => {
    expect(formatUsd(0.42, 'da-DK')).toBe('$0,42');
    expect(formatUsd(0.0006, 'en-US')).toBe('< $0.01');
    expect(formatUsd(0, 'en-US')).toBe('$0.00');
    expect(monthKey(new Date(2026, 11, 6))).toBe('usage:2026-12');
  });
});
