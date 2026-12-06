import {
  byTime,
  describeSupplements,
  extractSupplementTags,
  makeSupplement,
  newOnly,
  parseSupplementInputs,
  parseSupplements,
  parseTaken,
  toggleTaken,
} from './supplements';

describe('vitaminliste', () => {
  it('laver og renser et tilskud', () => {
    expect(makeSupplement({ name: '  D-vitamin ', amount: ' 10 µg ', time: 'morning' }, 'a')).toEqual({
      id: 'a',
      name: 'D-vitamin',
      amount: '10 µg',
      time: 'morning',
      from: 'me',
    });
    expect(makeSupplement({ name: '   ', amount: '', time: 'morning' }, 'b')).toBeNull();
  });
  it('tåler ugyldige data', () => {
    expect(parseSupplements(null)).toEqual([]);
    expect(parseSupplements('x')).toEqual([]);
    expect(parseSupplements('[{"id":"a","name":"Omega-3","time":"evening"},{"id":1},{"id":"c","name":"X","time":"nat"}]')).toEqual([
      { id: 'a', name: 'Omega-3', amount: '', time: 'evening', from: 'me' },
    ]);
    expect(parseTaken('["a",2]')).toEqual(['a']);
  });
  it('krydser af og fra', () => {
    expect(toggleTaken([], 'a')).toEqual(['a']);
    expect(toggleTaken(['a'], 'a')).toEqual([]);
  });
  it('grupperer efter tid', () => {
    const list = parseSupplements('[{"id":"a","name":"A","time":"evening"},{"id":"b","name":"B","time":"morning"}]');
    const g = byTime(list);
    expect(g.morning.map((s) => s.id)).toEqual(['b']);
    expect(g.evening.map((s) => s.id)).toEqual(['a']);
  });
});

describe('coachens forslag', () => {
  it('finder og fjerner koden', () => {
    const r = extractSupplementTags('Om vinteren anbefales D-vitamin.\n[[supplement:D-vitamin|10 µg|morning]]');
    expect(r.text).toBe('Om vinteren anbefales D-vitamin.');
    expect(r.suggestions).toEqual([{ name: 'D-vitamin', amount: '10 µg', time: 'morning' }]);
  });
  it('ignorerer forkert tid', () => {
    expect(extractSupplementTags('[[supplement:X|1|nat]]').suggestions).toEqual([]);
  });
  it('beskriver listen', () => {
    const list = parseSupplements('[{"id":"a","name":"Omega-3","amount":"1 kapsel","time":"evening"}]');
    expect(describeSupplements(list, ['a'])).toContain('Omega-3 (1 kapsel), evening ✓');
    expect(describeSupplements([], [])).toBe('Brugerens vitaminliste er tom.');
  });
});

describe('fra træner', () => {
  it('tilføjer kun nye navne', () => {
    const list = parseSupplements('[{"id":"a","name":"D-vitamin","time":"morning"}]');
    expect(
      newOnly(list, [
        { name: 'd-vitamin', amount: '', time: 'morning' },
        { name: 'Omega-3', amount: '', time: 'evening' },
        { name: 'omega-3', amount: '', time: 'evening' },
      ]).map((s) => s.name),
    ).toEqual(['Omega-3']);
  });
  it('læser højst 15', () => {
    const many = Array.from({ length: 20 }, (_, i) => ({ name: `V${i}`, time: 'morning' }));
    expect(parseSupplementInputs(many)).toHaveLength(15);
    expect(parseSupplementInputs('x')).toEqual([]);
  });
});
