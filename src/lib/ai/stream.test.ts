import { streamChat } from './chat';
import { readStreamEvent, splitSse } from './stream';

const sse = (objs: unknown[], done = false) =>
  objs.map((o) => `data: ${JSON.stringify(o)}\n\n`).join('') + (done ? 'data: [DONE]\n\n' : '');

function fakeResponse(chunks: string[], status = 200): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      for (const ch of chunks) c.enqueue(enc.encode(ch));
      c.close();
    },
  });
  return new Response(body, { status });
}

describe('splitSse', () => {
  it('deler hændelser og gemmer en halv hændelse til næste gang', () => {
    const { events, rest } = splitSse('data: {"a":1}\n\ndata: {"b"');
    expect(events).toEqual(['{"a":1}']);
    expect(rest).toBe('data: {"b"');
  });
  it('ignorerer event-linjer og håndterer \\r\\n', () => {
    expect(splitSse('event: x\r\ndata: {"a":1}\r\n\r\n').events).toEqual(['{"a":1}']);
  });
});

describe('readStreamEvent', () => {
  it('OpenAI: tekst, forbrug og slut', () => {
    expect(readStreamEvent('openai', '{"choices":[{"delta":{"content":"Hej"}}]}')).toEqual({ text: 'Hej' });
    expect(readStreamEvent('openai', '{"choices":[],"usage":{"prompt_tokens":10,"completion_tokens":5}}')).toEqual({ usage: { input: 10, output: 5 } });
    expect(readStreamEvent('openai', '[DONE]')).toEqual({ done: true });
  });
  it('Anthropic: tekst, forbrug, slut og fejl', () => {
    expect(readStreamEvent('anthropic', '{"type":"content_block_delta","delta":{"type":"text_delta","text":"Hej"}}')).toEqual({ text: 'Hej' });
    expect(readStreamEvent('anthropic', '{"type":"message_start","message":{"usage":{"input_tokens":12}}}')).toEqual({ usage: { input: 12 } });
    expect(readStreamEvent('anthropic', '{"type":"message_delta","usage":{"output_tokens":7}}')).toEqual({ usage: { output: 7 } });
    expect(readStreamEvent('anthropic', '{"type":"message_stop"}')).toEqual({ done: true });
    expect(readStreamEvent('anthropic', '{"type":"error","error":{"message":"overloaded"}}').error).toBe('overloaded');
    expect(readStreamEvent('anthropic', 'ikke json')).toEqual({});
  });
});

describe('streamChat', () => {
  it('samler teksten bid for bid (også når en hændelse er delt over to bidder)', async () => {
    const full = sse([{ choices: [{ delta: { content: 'Hej ' } }] }, { choices: [{ delta: { content: 'med dig' } }] }], true);
    const seen: string[] = [];
    const text = await streamChat('openai', 'k', 'm', 's', [{ role: 'user', content: 'x' }], {}, (t) => seen.push(t), async () =>
      fakeResponse([full.slice(0, full.indexOf('\n\n') + 10), full.slice(full.indexOf('\n\n') + 10)]),
    );
    expect(text).toBe('Hej med dig');
    expect(seen).toEqual(['Hej ', 'Hej med dig']);
  });

  it('sender stream:true til udbyderen', async () => {
    let body = '';
    await streamChat('anthropic', 'k', 'm', 's', [{ role: 'user', content: 'x' }], { maxTokens: 100 }, () => undefined, async (_u, init) => {
      body = String(init.body);
      return fakeResponse([sse([{ type: 'content_block_delta', delta: { type: 'text_delta', text: 'ok' } }, { type: 'message_stop' }])]);
    });
    expect(JSON.parse(body).stream).toBe(true);
  });

  it('giver den rigtige fejl ved forkert nøgle', async () => {
    await expect(
      streamChat('openai', 'k', 'm', 's', [], {}, () => undefined, async () => new Response('nope', { status: 401 })),
    ).rejects.toMatchObject({ code: 'invalid-key' });
  });
});
