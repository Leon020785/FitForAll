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

describe('klokkeslæt og coachens koder', () => {
  const { parseClock, slotForClock, extractSupplementTags, makeSupplement, findByName } =
    jest.requireActual('./supplements') as typeof import('./supplements');

  it('læser klokkeslæt i flere former', () => {
    expect(parseClock('7:30')).toBe('07:30');
    expect(parseClock('07.30')).toBe('07:30');
    expect(parseClock('1730')).toBe('17:30');
    expect(parseClock('25:00')).toBeNull();
    expect(parseClock('')).toBeNull();
  });

  it('klokkeslæt bestemmer del af dagen', () => {
    expect(slotForClock('08:00')).toBe('morning');
    expect(slotForClock('12:30')).toBe('midday');
    expect(slotForClock('21:00')).toBe('evening');
    expect(makeSupplement({ name: 'Magnesium', amount: '', time: 'morning', clock: '22:00' }, 'x')).toMatchObject({ time: 'evening', clock: '22:00' });
  });

  it('coachen kan foreslå med klokkeslæt og fjerne', () => {
    const r = extractSupplementTags('Godt valg.\n[[supplement:D-vitamin|10 µg|08:00]]\n[[supplement:Magnesium|200 mg|evening]]\n[[supplement-remove:Zink]]');
    expect(r.text).toBe('Godt valg.');
    expect(r.suggestions).toEqual([
      { name: 'D-vitamin', amount: '10 µg', time: 'morning', clock: '08:00' },
      { name: 'Magnesium', amount: '200 mg', time: 'evening' },
    ]);
    expect(r.removals).toEqual(['Zink']);
  });

  it('ugyldig tid springes over', () => {
    expect(extractSupplementTags('[[supplement:X|1|noon]]').suggestions).toEqual([]);
  });

  it('finder vitamin uanset store/små bogstaver', () => {
    const list = [makeSupplement({ name: 'D-vitamin', amount: '', time: 'morning' }, 'a')!];
    expect(findByName(list, 'd-VITAMIN')?.id).toBe('a');
  });
});
