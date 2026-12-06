import { extractFeatureTag, featurePromptLines, parseDone, pendingFeatures } from './discover';

const all = { minor: false, hasAi: true, hasMealPlan: true };

describe('pendingFeatures', () => {
  it('springer prøvede funktioner over', () => {
    expect(pendingFeatures(['gps'], all)).not.toContain('gps');
    expect(pendingFeatures([], all)[0]).toBe('gps');
  });
  it('skjuler funktioner, der ikke kan bruges', () => {
    const list = pendingFeatures([], { minor: true, hasAi: false, hasMealPlan: false });
    expect(list).not.toContain('machine');
    expect(list).not.toContain('shopping');
    expect(list).not.toContain('photos');
    expect(list).toContain('gps');
  });
});

describe('parseDone', () => {
  it('tåler tomme og ugyldige data', () => {
    expect(parseDone(null)).toEqual([]);
    expect(parseDone('ikke json')).toEqual([]);
    expect(parseDone('{"a":1}')).toEqual([]);
    expect(parseDone('["gps","findes-ikke",3]')).toEqual(['gps']);
  });
});

describe('extractFeatureTag', () => {
  it('fjerner koden og finder funktionen', () => {
    expect(extractFeatureTag('Prøv indkøbslisten.\n[[open:shopping]]')).toEqual({ text: 'Prøv indkøbslisten.', feature: 'shopping' });
  });
  it('ignorerer ukendte funktioner', () => {
    expect(extractFeatureTag('Hej [[open:hack]]')).toEqual({ text: 'Hej', feature: null });
  });
  it('lader tekst uden kode være', () => {
    expect(extractFeatureTag('Bare tekst')).toEqual({ text: 'Bare tekst', feature: null });
  });
});

describe('featurePromptLines', () => {
  it('nævner kun funktioner, brugeren kan bruge', () => {
    const text = featurePromptLines({ minor: true, hasAi: true, hasMealPlan: false }).join('\n');
    expect(text).not.toContain('- photos');
    expect(text).not.toContain('- shopping');
    expect(text).toContain('- gps');
  });
});
