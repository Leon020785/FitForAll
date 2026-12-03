import { cleanApiKey, PROVIDERS, verifyApiKey } from './providers';

/** Laver en falsk fetch, der svarer med en bestemt statuskode. */
const fakeFetch = (status: number) =>
  jest.fn(async () => ({ ok: status >= 200 && status < 300, status }) as Response);

describe('cleanApiKey', () => {
  it('fjerner mellemrum og linjeskift fra en kopieret nøgle', () => {
    expect(cleanApiKey('  sk-abc\n123 ')).toBe('sk-abc123');
  });
});

describe('verifyApiKey', () => {
  it('godkender en nøgle, når udbyderen svarer 200', async () => {
    expect(await verifyApiKey('openai', 'sk-test', fakeFetch(200))).toBe('valid');
  });

  it('afviser en nøgle ved 401', async () => {
    expect(await verifyApiKey('anthropic', 'sk-ant-test', fakeFetch(401))).toBe('invalid');
  });

  it('melder netværksfejl, når der ikke er forbindelse', async () => {
    const offline = jest.fn(async () => {
      throw new Error('offline');
    });
    expect(await verifyApiKey('openai', 'sk-test', offline as unknown as typeof fetch)).toBe(
      'network-error',
    );
  });

  it('sender nøglen i den header, udbyderen forventer', async () => {
    const f = fakeFetch(200);
    await verifyApiKey('anthropic', 'sk-ant-xyz', f);
    expect(f).toHaveBeenCalledWith(PROVIDERS.anthropic.verifyUrl, {
      headers: { 'x-api-key': 'sk-ant-xyz', 'anthropic-version': '2023-06-01' },
    });
  });
});
