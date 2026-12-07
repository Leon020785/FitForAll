import { ChatError, buildChatRequest, errorFromStatus, parseChatResponse, selectModel, sendChat } from './chat';
import { buildCoachSystemPrompt, GUARDRAILS, HEALTH_RULES } from './coach-prompt';

describe('selectModel', () => {
  it('vælger en foretrukken model, når den findes', () => {
    expect(selectModel('anthropic', ['claude-haiku-5-5', 'claude-sonnet-5-5'])).toBe('claude-sonnet-5-5');
  });
  it('falder tilbage til et mønster og springer lyd- og søgemodeller over', () => {
    expect(selectModel('openai', ['gpt-4o-search-preview', 'gpt-audio', 'gpt-9'])).toBe('gpt-9');
  });
  it('giver null, når intet passer', () => {
    expect(selectModel('openai', ['whisper-1'])).toBeNull();
  });
});

describe('buildChatRequest', () => {
  const messages = [{ role: 'user' as const, content: 'Hej' }];

  it('OpenAI: systembeskeden er første besked', () => {
    const { url, init } = buildChatRequest('openai', 'sk-x', 'gpt-5.5', 'SYS', messages);
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    expect(JSON.parse(init.body as string).messages[0]).toEqual({ role: 'system', content: 'SYS' });
  });

  it('Anthropic: systembeskeden sendes som eget felt', () => {
    const { url, init } = buildChatRequest('anthropic', 'sk-ant-x', 'claude-sonnet-5-5', 'SYS', messages);
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    const body = JSON.parse(init.body as string);
    expect(body.system).toBe('SYS');
    expect(body.messages).toEqual(messages);
  });
});

describe('billeder', () => {
  const withImage = [{ role: 'user' as const, content: 'Hvor meget?', imageBase64: 'QUJD' }];

  it('OpenAI: billede som data-URL ved siden af teksten', () => {
    const { init } = buildChatRequest('openai', 'k', 'm', 'S', withImage);
    expect(JSON.parse(init.body as string).messages[1]).toEqual({
      role: 'user',
      content: [
        { type: 'text', text: 'Hvor meget?' },
        { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,QUJD' } },
      ],
    });
  });

  it('Anthropic: billede som base64-blok før teksten', () => {
    const { init } = buildChatRequest('anthropic', 'k', 'm', 'S', withImage);
    expect(JSON.parse(init.body as string).messages[0].content).toEqual([
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: 'QUJD' } },
      { type: 'text', text: 'Hvor meget?' },
    ]);
  });

  it('sender aldrig billedfeltet videre som det er', () => {
    const { init } = buildChatRequest('anthropic', 'k', 'm', 'S', [{ role: 'user', content: 'Hej' }]);
    expect(JSON.parse(init.body as string).messages[0]).toEqual({ role: 'user', content: 'Hej' });
  });
});

describe('ChatOptions', () => {
  it('OpenAI: beder om JSON og sætter maks. længde', () => {
    const { init } = buildChatRequest('openai', 'k', 'm', 'S', [], { json: true, maxTokens: 4000 });
    const body = JSON.parse(init.body as string);
    expect(body.response_format).toEqual({ type: 'json_object' });
    expect(body.max_completion_tokens).toBe(4000);
  });
  it('Anthropic: bruger max_tokens', () => {
    const { init } = buildChatRequest('anthropic', 'k', 'm', 'S', [], { maxTokens: 4000 });
    expect(JSON.parse(init.body as string).max_tokens).toBe(4000);
  });
});

describe('parseChatResponse', () => {
  it('læser OpenAI-svar', () => {
    expect(parseChatResponse('openai', { choices: [{ message: { content: 'Hej!' } }] })).toBe('Hej!');
  });
  it('læser Anthropic-svar og samler tekstblokke', () => {
    const json = { content: [{ type: 'text', text: 'Del 1' }, { type: 'text', text: 'Del 2' }] };
    expect(parseChatResponse('anthropic', json)).toBe('Del 1\nDel 2');
  });
});

describe('sendChat', () => {
  it('kaster invalid-key ved 401', async () => {
    const f = jest.fn(async () => ({ ok: false, status: 401 }) as Response);
    await expect(sendChat('openai', 'sk-x', 'gpt-5.5', 'SYS', [], {}, f)).rejects.toEqual(
      new ChatError('invalid-key'),
    );
  });
});

describe('buildCoachSystemPrompt', () => {
  const prompt = buildCoachSystemPrompt({
    body: { sex: 'female', ageYears: 50, heightCm: 165, weightKg: 70 },
    activity: 'light',
    diet: { diet: 'omnivore', excludedFoods: ['fisk'] },
    detailLevel: 'simple',
  });

  it('indeholder profil og ligevægtsindtag', () => {
    expect(prompt).toContain('Kvinde, 50 år, 165 cm, 70 kg');
    expect(prompt).toContain('ca. 1815 kcal/dag');
  });
  it('indeholder fravalg og alle sikkerhedsregler', () => {
    expect(prompt).toContain('fisk');
    GUARDRAILS.forEach((rule) => expect(prompt).toContain(rule));
  });
  it('indeholder reglerne om sygdom, skader og lægens råd', () => {
    HEALTH_RULES.forEach((rule) => expect(prompt).toContain(rule));
    expect(prompt).toContain('insulin');
    expect(prompt).toContain('112');
  });
});

describe('coachen kender kostplanen', () => {
  const plan = {
    targetKcal: 1800,
    meals: [
      {
        slot: 'breakfast' as const,
        time: '07:00',
        options: [
          { name: 'Havregrød', kcal: 420, proteinG: 18, carbsG: 60, fatG: 10, ingredients: [], tags: [] },
          { name: 'Rugbrød med æg', kcal: 450, proteinG: 22, carbsG: 40, fatG: 18, ingredients: [], tags: [] },
        ],
      },
    ],
  };

  it('nævner den valgte ret og alternativerne', () => {
    const prompt = buildCoachSystemPrompt({
      body: null,
      activity: 'light',
      diet: { diet: 'omnivore', excludedFoods: [] },
      detailLevel: 'simple',
      mealPlan: { plan, selected: [1] },
    });
    expect(prompt).toContain('Morgenmad (07:00): Rugbrød med æg, ca. 450 kcal');
    expect(prompt).toContain('Alternativer: Havregrød');
  });

  it('fortæller, når der ingen plan er', () => {
    const prompt = buildCoachSystemPrompt({
      body: null,
      activity: 'light',
      diet: { diet: 'omnivore', excludedFoods: [] },
      detailLevel: 'simple',
    });
    expect(prompt).toContain('ingen kostplan for i dag');
  });
});

describe('errorFromStatus', () => {
  it('genkender manglende penge på kontoen hos begge udbydere', () => {
    expect(errorFromStatus(429, '{"error":{"code":"insufficient_quota"}}').code).toBe('no-credit');
    expect(errorFromStatus(400, '{"error":{"message":"Your credit balance is too low"}}').code).toBe('no-credit');
  });
  it('skelner mellem forkert nøgle og for mange kald', () => {
    expect(errorFromStatus(401).code).toBe('invalid-key');
    expect(errorFromStatus(429, '{"error":{"code":"rate_limit_exceeded"}}').code).toBe('rate-limit');
    expect(errorFromStatus(500).code).toBe('unknown');
  });
});
