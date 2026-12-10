/**
 * Streaming (= svaret vises bid for bid, mens AI'en skriver det).
 * Både OpenAI og Anthropic sender SSE (Server-Sent Events): linjer med "data: {...}".
 * Ren logik uden netværk, så det kan testes.
 */
import type { AiProvider } from './providers';
import type { TokenUsage } from './usage';

/** Deler en tekstbuffer op i SSE-hændelser. `rest` er en ufærdig hændelse, der venter på mere tekst. */
export function splitSse(buffer: string): { events: string[]; rest: string } {
  const normalized = buffer.replace(/\r\n/g, '\n');
  const parts = normalized.split('\n\n');
  const rest = parts.pop() ?? '';
  const events = parts
    .map((block) =>
      block
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5).trimStart())
        .join('\n'),
    )
    .filter((data) => data !== '');
  return { events, rest };
}

export interface StreamChunk {
  text?: string;
  usage?: Partial<TokenUsage>;
  done?: boolean;
  /** Udbyderen meldte en fejl midt i svaret. */
  error?: string;
}

const n = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0);

/** Læser én SSE-hændelse fra udbyderen: ny tekst, forbrug eller slut. */
export function readStreamEvent(provider: AiProvider, data: string): StreamChunk {
  if (data === '[DONE]') return { done: true };
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(data) as Record<string, unknown>;
  } catch {
    return {};
  }
  if (provider === 'openai') {
    const choices = o.choices as { delta?: { content?: unknown } }[] | undefined;
    const text = choices?.[0]?.delta?.content;
    const u = o.usage as Record<string, unknown> | null | undefined;
    const err = o.error as { message?: string } | undefined;
    return {
      ...(typeof text === 'string' && text ? { text } : {}),
      ...(u ? { usage: { input: n(u.prompt_tokens), output: n(u.completion_tokens) } } : {}),
      ...(err ? { error: err.message ?? 'error' } : {}),
    };
  }
  switch (o.type) {
    case 'content_block_delta': {
      const d = o.delta as { type?: string; text?: unknown } | undefined;
      return d?.type === 'text_delta' && typeof d.text === 'string' ? { text: d.text } : {};
    }
    case 'message_start': {
      const u = (o.message as { usage?: Record<string, unknown> } | undefined)?.usage;
      return u ? { usage: { input: n(u.input_tokens) + n(u.cache_read_input_tokens) + n(u.cache_creation_input_tokens) } } : {};
    }
    case 'message_delta': {
      const u = o.usage as Record<string, unknown> | undefined;
      return u ? { usage: { output: n(u.output_tokens) } } : {};
    }
    case 'message_stop':
      return { done: true };
    case 'error':
      return { error: (o.error as { message?: string } | undefined)?.message ?? 'error' };
    default:
      return {};
  }
}
