/**
 * AI-udbydere, brugeren kan forbinde med sin egen nøgle (US-09).
 * Kaldet går direkte fra telefonen til udbyderen – aldrig via vores server (NFK-01).
 */

export type AiProvider = 'openai' | 'anthropic';

interface ProviderConfig {
  /** Navnet, brugeren kender. */
  label: string;
  /** Firmaet bag. */
  company: string;
  /** Hvordan en nøgle typisk starter – bruges kun som hjælp, ikke som krav. */
  keyPrefix: string;
  /** Endpoint, der kræver en gyldig nøgle men ikke koster tokens. */
  verifyUrl: string;
  headers: (apiKey: string) => Record<string, string>;
  /** Til guiden "Sådan får du en nøgle". Links tjekket mod udbydernes egne sider. */
  guide: {
    /** Udviklersiden – en anden konto end chat-abonnementet. */
    site: string;
    /** Hvor man opretter konto og sætter penge ind. */
    accountUrl: string;
    /** Siden, hvor man laver nøglen. */
    keysUrl: string;
    /** Knappen, brugeren skal trykke på for at lave en nøgle. */
    createButton: string;
  };
}

export const PROVIDERS: Record<AiProvider, ProviderConfig> = {
  openai: {
    label: 'ChatGPT',
    company: 'OpenAI',
    keyPrefix: 'sk-',
    verifyUrl: 'https://api.openai.com/v1/models',
    headers: (apiKey) => ({ Authorization: `Bearer ${apiKey}` }),
    guide: {
      site: 'platform.openai.com',
      accountUrl: 'https://platform.openai.com/settings/organization/billing',
      keysUrl: 'https://platform.openai.com/api-keys',
      createButton: 'Create new secret key',
    },
  },
  anthropic: {
    label: 'Claude',
    company: 'Anthropic',
    keyPrefix: 'sk-ant-',
    verifyUrl: 'https://api.anthropic.com/v1/models',
    headers: (apiKey) => ({ 'x-api-key': apiKey, 'anthropic-version': '2023-06-01' }),
    guide: {
      site: 'platform.claude.com',
      accountUrl: 'https://platform.claude.com',
      keysUrl: 'https://platform.claude.com/settings/keys',
      createButton: 'Create key',
    },
  },
};

export type VerifyResult = 'valid' | 'invalid' | 'network-error' | 'unknown-error';

/** Rydder mellemrum og linjeskift, der ofte kommer med, når man kopierer en nøgle. */
export function cleanApiKey(raw: string): string {
  return raw.replace(/\s+/g, '');
}

/**
 * Tester nøglen hos udbyderen. fetchFn kan udskiftes i tests,
 * så vi kan teste uden internet og uden en rigtig nøgle.
 */
export async function verifyApiKey(
  provider: AiProvider,
  apiKey: string,
  fetchFn: typeof fetch = fetch,
): Promise<VerifyResult> {
  const config = PROVIDERS[provider];
  try {
    const response = await fetchFn(config.verifyUrl, { headers: config.headers(apiKey) });
    if (response.ok) return 'valid';
    if (response.status === 401 || response.status === 403) return 'invalid';
    return 'unknown-error';
  } catch {
    return 'network-error';
  }
}
