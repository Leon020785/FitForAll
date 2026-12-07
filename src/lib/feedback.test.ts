import { buildFeedbackPrompt, crashBody, deviceBlock, mailtoUrl, SUPPORT_EMAIL } from './feedback';

const info = { appVersion: '1.0.0', platform: 'ios', osVersion: '18.2', language: 'da' };

describe('feedback', () => {
  it('laver et mailto-link til support', () => {
    const url = mailtoUrl('Fejl', 'Hej & tak');
    expect(url.startsWith(`mailto:${SUPPORT_EMAIL}?subject=Fejl&body=`)).toBe(true);
    expect(url).toContain('Hej%20%26%20tak');
  });
  it('forkorter lange beskeder', () => {
    expect(decodeURIComponent(mailtoUrl('x', 'a'.repeat(5000)).split('body=')[1]).length).toBe(1801);
  });
  it('enhedsblokken er kort og synlig', () => {
    expect(deviceBlock(info)).toBe('---\nFitForAll 1.0.0\nios 18.2\nSprog: da');
  });
  it('fejlrapport med de første linjer af stakken', () => {
    const body = crashBody('Boom', Array.from({ length: 20 }, (_, i) => `at f${i}`).join('\n'), info, 'Appen gik ned.');
    expect(body).toContain('Fejl: Boom');
    expect(body).toContain('at f7');
    expect(body).not.toContain('at f8');
  });
  it('AI-prompten beskytter persondata', () => {
    expect(buildFeedbackPrompt('bug')).toContain('Medtag aldrig persondata');
    expect(buildFeedbackPrompt('trainer')).toContain('personlig træner');
  });
});
