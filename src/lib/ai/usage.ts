/**
 * Forbrug af brugerens egen AI: tokens (små tekststykker, ca. ¾ ord) og et prisskøn.
 * Tallene kommer fra udbyderens eget svar, så de er præcise; prisen er et skøn ud
 * fra listepriserne herunder. Den endelige regning står altid hos udbyderen.
 */
import type { AiProvider } from './providers';

export interface TokenUsage {
  input: number;
  output: number;
}

/**
 * Listepriser i USD pr. million tokens (ind / ud). Tjekket december 2026 mod
 * udbydernes prissider. Ukendt model = intet prisskøn (kun tokens vises).
 */
export const PRICES_USD_PER_M: Record<string, { input: number; output: number }> = {
  'gpt-5.6-sol': { input: 4, output: 20 },
  'gpt-5.6-terra': { input: 2, output: 12 },
  'gpt-5.6-luna': { input: 0.2, output: 1.2 },
  'gpt-5.5': { input: 5, output: 30 },
  'claude-sonnet-5-5': { input: 2, output: 10 },
  // Gælder beskeder under 100.000 tokens, hvilket appens beskeder altid er.
  'claude-haiku-5-5': { input: 0.1, output: 0.5 },
};

const count = (v: unknown): number => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? Math.round(v) : 0);

/** Læser tokenforbruget ud af de to udbyderes svar. Mangler det, gives null. */
export function parseUsage(provider: AiProvider, json: unknown): TokenUsage | null {
  if (typeof json !== 'object' || json === null) return null;
  const u = (json as { usage?: Record<string, unknown> }).usage;
  if (!u) return null;
  const usage =
    provider === 'openai'
      ? // completion_tokens indeholder også "tænke"-tokens, som også betales som output.
        { input: count(u.prompt_tokens), output: count(u.completion_tokens) }
      : {
          input: count(u.input_tokens) + count(u.cache_read_input_tokens) + count(u.cache_creation_input_tokens),
          output: count(u.output_tokens),
        };
  return usage.input + usage.output > 0 ? usage : null;
}

/** Prisskøn i USD for ét svar. null = ukendt model. */
export function estimateUsd(model: string, usage: TokenUsage): number | null {
  const price = PRICES_USD_PER_M[model];
  if (!price) return null;
  return (usage.input * price.input + usage.output * price.output) / 1_000_000;
}

/** Samlet forbrug for én måned (gemt på telefonen). */
export interface MonthUsage {
  replies: number;
  input: number;
  output: number;
  usd: number;
  /** Mindst ét svar kom fra en model uden kendt pris. */
  unpriced: boolean;
}

export const EMPTY_MONTH: MonthUsage = { replies: 0, input: 0, output: 0, usd: 0, unpriced: false };

/** Nøglen for en måned, fx "usage:2026-12". */
export function monthKey(date: Date = new Date()): string {
  return `usage:${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function addUsage(month: MonthUsage, model: string, usage: TokenUsage): MonthUsage {
  const usd = estimateUsd(model, usage);
  return {
    replies: month.replies + 1,
    input: month.input + usage.input,
    output: month.output + usage.output,
    usd: month.usd + (usd ?? 0),
    unpriced: month.unpriced || usd === null,
  };
}

export function parseMonth(raw: string | null): MonthUsage {
  if (!raw) return EMPTY_MONTH;
  try {
    const o = JSON.parse(raw) as Partial<MonthUsage>;
    return {
      replies: count(o.replies),
      input: count(o.input),
      output: count(o.output),
      usd: typeof o.usd === 'number' && o.usd >= 0 ? o.usd : 0,
      unpriced: o.unpriced === true,
    };
  } catch {
    return EMPTY_MONTH;
  }
}

/** "$0,42" – under en cent vises som "< $0,01", så det aldrig ser ud som gratis. */
export function formatUsd(usd: number, locale: string): string {
  const fmt = (n: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
  if (usd > 0 && usd < 0.01) return `< $${fmt(0.01)}`;
  return `$${fmt(usd)}`;
}
