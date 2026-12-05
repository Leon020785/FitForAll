import { PROVIDERS, type AiProvider } from './providers';
import { parseUsage, type TokenUsage } from './usage';

/**
 * Chat med brugerens egen AI (US-10). Kaldet går direkte fra telefonen
 * til OpenAI eller Anthropic med brugerens nøgle (NFK-01).
 */

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  /** Valgfrit billede (JPEG som base64), fx et foto af maden. */
  imageBase64?: string;
}

/** Omsætter vores besked til hver udbyders format – med billede, hvis der er et. */
function toProviderMessage(provider: AiProvider, m: ChatMessage): unknown {
  if (!m.imageBase64 || m.role !== 'user') return { role: m.role, content: m.content };
  if (provider === 'openai') {
    return {
      role: 'user',
      content: [
        { type: 'text', text: m.content },
        { type: 'image_url', image_url: { url: `data:image/jpeg;base64,${m.imageBase64}` } },
      ],
    };
  }
  return {
    role: 'user',
    content: [
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: m.imageBase64 } },
      { type: 'text', text: m.content },
    ],
  };
}

export type ChatErrorCode = 'invalid-key' | 'no-credit' | 'rate-limit' | 'network' | 'unknown';

export class ChatError extends Error {
  constructor(public code: ChatErrorCode) {
    super(code);
  }
}

/**
 * Foretrukne modeller, nyeste først. Modelnavne skifter tit, så vi vælger ud fra
 * den liste, udbyderen selv returnerer – og falder tilbage til et mønster.
 */
const PREFERRED_MODELS: Record<AiProvider, string[]> = {
  openai: ['gpt-5.6-sol', 'gpt-5.5', 'chat-latest'],
  anthropic: ['claude-sonnet-5-5', 'claude-haiku-5-5'],
};

/** Ord, der afslører en model til noget andet end almindelig tekst-chat. */
const NON_CHAT_WORDS = ['audio', 'realtime', 'transcribe', 'search', 'image', 'tts', 'embedding'];

function isFallbackChatModel(provider: AiProvider, id: string): boolean {
  if (NON_CHAT_WORDS.some((word) => id.includes(word))) return false;
  return provider === 'openai' ? /^gpt-\d/.test(id) : /^claude-.*sonnet/.test(id);
}

/** Vælger den bedste tilgængelige model ud fra udbyderens modelliste. */
export function selectModel(provider: AiProvider, availableIds: string[]): string | null {
  const preferred = PREFERRED_MODELS[provider].find((id) => availableIds.includes(id));
  if (preferred) return preferred;
  const matches = availableIds.filter((id) => isFallbackChatModel(provider, id)).sort().reverse();
  return matches[0] ?? null;
}

/**
 * Oversætter udbyderens fejl. "Ingen penge på kontoen" er den mest almindelige fejl
 * for nye brugere, så den får sin egen besked:
 * OpenAI svarer 429 med "insufficient_quota", Anthropic svarer 400 med "credit balance".
 */
export function errorFromStatus(status: number, body = ''): ChatError {
  const text = body.toLowerCase();
  if (status === 401 || status === 403) return new ChatError('invalid-key');
  if (text.includes('insufficient_quota') || text.includes('credit balance')) return new ChatError('no-credit');
  if (status === 429) return new ChatError('rate-limit');
  return new ChatError('unknown');
}

async function errorFromResponse(response: Response): Promise<ChatError> {
  let body = '';
  try {
    body = await response.text();
  } catch {
    // Uden svartekst bruger vi bare statuskoden.
  }
  return errorFromStatus(response.status, body);
}

async function safeFetch(fetchFn: typeof fetch, url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetchFn(url, init);
  } catch {
    throw new ChatError('network');
  }
}

/** Henter udbyderens modelliste og vælger en model. */
export async function pickModel(
  provider: AiProvider,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  const config = PROVIDERS[provider];
  const response = await safeFetch(fetchFn, config.verifyUrl, { headers: config.headers(apiKey) });
  if (!response.ok) throw await errorFromResponse(response);
  const json = (await response.json()) as { data?: { id: string }[] };
  const model = selectModel(provider, (json.data ?? []).map((m) => m.id));
  if (!model) throw new ChatError('unknown');
  return model;
}

/** Bygger selve HTTP-kaldet – adskilt, så det kan testes uden netværk. */
export interface ChatOptions {
  /** Maks. længde på svaret. Kostplaner kræver mere end almindelig chat. */
  maxTokens?: number;
  /** Bed om et svar i ren JSON (bruges til kostplaner). */
  json?: boolean;
}

export function buildChatRequest(
  provider: AiProvider,
  apiKey: string,
  model: string,
  system: string,
  messages: ChatMessage[],
  options: ChatOptions = {},
): { url: string; init: RequestInit } {
  const maxTokens = options.maxTokens ?? 1024;
  const headers = { ...PROVIDERS[provider].headers(apiKey), 'Content-Type': 'application/json' };

  if (provider === 'openai') {
    return {
      url: 'https://api.openai.com/v1/chat/completions',
      init: {
        method: 'POST',
        headers,
        body: JSON.stringify({
          model,
          messages: [{ role: 'system', content: system }, ...messages.map((m) => toProviderMessage(provider, m))],
          // Kun ved eksplicit ønske: tænkende modeller bruger en del af grænsen på at tænke.
          ...(options.maxTokens ? { max_completion_tokens: options.maxTokens } : {}),
          ...(options.json ? { response_format: { type: 'json_object' } } : {}),
        }),
      },
    };
  }
  return {
    url: 'https://api.anthropic.com/v1/messages',
    init: {
      method: 'POST',
      headers,
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        system,
        messages: messages.map((m) => toProviderMessage(provider, m)),
      }),
    },
  };
}

/** Læser svarteksten ud af de to udbyderes forskellige svarformater. */
export function parseChatResponse(provider: AiProvider, json: unknown): string {
  if (provider === 'openai') {
    const text = (json as { choices?: { message?: { content?: string } }[] }).choices?.[0]?.message
      ?.content;
    if (typeof text === 'string') return text;
  } else {
    const blocks = (json as { content?: { type: string; text?: string }[] }).content ?? [];
    const text = blocks
      .filter((b) => b.type === 'text' && b.text)
      .map((b) => b.text)
      .join('\n');
    if (text) return text;
  }
  throw new ChatError('unknown');
}

type UsageListener = (provider: AiProvider, model: string, usage: TokenUsage) => void;
let usageListener: UsageListener | null = null;

/** Appen registrerer her, hvor forbruget skal gemmes (holdt adskilt, så chat kan testes uden database). */
export function setUsageListener(listener: UsageListener | null): void {
  usageListener = listener;
}

export async function sendChat(
  provider: AiProvider,
  apiKey: string,
  model: string,
  system: string,
  messages: ChatMessage[],
  options: ChatOptions = {},
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  const { url, init } = buildChatRequest(provider, apiKey, model, system, messages, options);
  const response = await safeFetch(fetchFn, url, init);
  if (!response.ok) throw await errorFromResponse(response);
  const json: unknown = await response.json();
  const text = parseChatResponse(provider, json);
  const usage = parseUsage(provider, json);
  if (usage && usageListener) {
    try {
      usageListener(provider, model, usage);
    } catch {
      // Forbrugstælleren må aldrig stoppe et svar.
    }
  }
  return text;
}
