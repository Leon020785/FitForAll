import {
  parseFoodItems,
  parseStoredLog,
  serializeLog,
  splitIntoChunks,
  sumEntries,
  toEntries,
  todayKey,
  validateManualEntry,
} from './food-log';

const oats = { name: 'Havregryn', amount: '60 g', kcal: 230, proteinG: 8, carbsG: 38, fatG: 4 };

describe('todayKey', () => {
  it('bruger lokal dato med foranstillede nuller', () => {
    expect(todayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});

describe('sumEntries', () => {
  it('lægger kcal og makroer sammen', () => {
    expect(sumEntries([oats, { ...oats, kcal: 100 }])).toEqual({ kcal: 330, proteinG: 16, carbsG: 76, fatG: 8 });
  });
});

describe('parseFoodItems', () => {
  it('springer ugyldige linjer over og afrunder', () => {
    const items = parseFoodItems([
      { name: ' Æg ', amount: '2 stk. (ca. 120 g)', kcal: 155.4, proteinG: 13 },
      { name: '', kcal: 100 },
      { name: 'Kage', kcal: -5 },
      'tekst',
    ]);
    expect(items).toEqual([{ name: 'Æg', amount: '2 stk. (ca. 120 g)', kcal: 155, proteinG: 13, carbsG: 0, fatG: 0 }]);
  });

  it('giver null for tom eller forkert liste', () => {
    expect(parseFoodItems([])).toBeNull();
    expect(parseFoodItems(null)).toBeNull();
  });
});

describe('validateManualEntry', () => {
  it('accepterer navn og kcal, makroer er valgfrie og må have komma', () => {
    const r = validateManualEntry({ name: 'Banan', kcal: '105', protein: '1,3', carbs: '', fat: '' });
    expect(r).toEqual({ ok: true, item: { name: 'Banan', amount: '', kcal: 105, proteinG: 1, carbsG: 0, fatG: 0 } });
  });

  it('afviser manglende navn, kcal og urealistiske tal', () => {
    expect(validateManualEntry({ name: ' ', kcal: '100', protein: '', carbs: '', fat: '' })).toEqual({ ok: false, error: 'name' });
    expect(validateManualEntry({ name: 'X', kcal: '', protein: '', carbs: '', fat: '' })).toEqual({ ok: false, error: 'kcal' });
    expect(validateManualEntry({ name: 'X', kcal: '9000', protein: '', carbs: '', fat: '' })).toEqual({ ok: false, error: 'kcal' });
    expect(validateManualEntry({ name: 'X', kcal: '100', protein: 'abc', carbs: '', fat: '' })).toEqual({ ok: false, error: 'macro' });
  });
});

describe('gem og indlæs', () => {
  const now = new Date(2026, 11, 3, 8, 5);
  const log = { date: '2026-12-03', entries: toEntries([oats], 'ai', now) };

  it('giver samme log tilbage samme dag', () => {
    expect(parseStoredLog(serializeLog(log), '2026-12-03')).toEqual(log);
    expect(log.entries[0].time).toBe('08:05');
  });

  it('starter tom på en ny dag', () => {
    expect(parseStoredLog(serializeLog(log), '2026-12-04')).toEqual({ date: '2026-12-04', entries: [] });
  });

  it('tåler ødelagte data', () => {
    expect(parseStoredLog('{ikke json', '2026-12-03')).toBeNull();
    expect(parseStoredLog('{"v":2}', '2026-12-03')).toBeNull();
    expect(parseStoredLog(null, '2026-12-03')).toBeNull();
  });
});

describe('splitIntoChunks', () => {
  it('deler og samler uden tab', () => {
    const text = 'æøå'.repeat(700);
    const chunks = splitIntoChunks(text, 1000);
    expect(chunks).toHaveLength(3);
    expect(chunks.join('')).toBe(text);
    expect(splitIntoChunks('')).toEqual(['']);
  });
});

describe('dagsdele', () => {
  const { dayPart, slotPart, groupByDayPart, serializeLog, parseStoredLog, toEntries } = jest.requireActual('./food-log') as typeof import('./food-log');
  const item = { name: 'Havregrød', amount: '', kcal: 300, proteinG: 10, carbsG: 50, fatG: 5 };

  it('nat (00–04) hører til aften', () => {
    expect(dayPart('02:10')).toBe('evening');
    expect(dayPart('04:00')).toBe('morning');
    expect(dayPart('12:00')).toBe('midday');
  });

  it('kostplanens måltid bruger sin slot', () => {
    expect(slotPart('breakfast')).toBe('morning');
    expect(slotPart('dinner', '07:00')).toBe('evening');
    expect(slotPart('snack', '15:00')).toBe('afternoon');
    expect(slotPart('preWorkout', '08:00')).toBe('morning');
  });

  it('en valgt dagsdel vinder over klokkeslættet og gemmes', () => {
    const [e] = toEntries([item], 'plan', new Date(2026, 11, 6, 2, 0), 'morning');
    expect(groupByDayPart([e])[0].part).toBe('morning');
    const back = parseStoredLog(serializeLog({ date: '2026-12-06', entries: [e] }), '2026-12-06');
    expect(back?.entries[0].part).toBe('morning');
  });

  it('gamle logs uden dagsdel kan stadig læses', () => {
    const [e] = toEntries([item], 'manual', new Date(2026, 11, 6, 13, 0));
    const back = parseStoredLog(serializeLog({ date: '2026-12-06', entries: [e] }), '2026-12-06');
    expect(back?.entries[0].part).toBeUndefined();
    expect(groupByDayPart(back!.entries)[0].part).toBe('midday');
  });
});

describe('forskudt dag (natarbejde)', () => {
  const { dayPart, slotPart } = jest.requireActual('./food-log') as typeof import('./food-log');
  it('første måltid kl. 16 = start på dagen', () => {
    expect(dayPart('16:00', 9)).toBe('morning');
    expect(dayPart('21:00', 9)).toBe('midday');
    expect(dayPart('03:00', 9)).toBe('evening');
    expect(slotPart('snack', '22:00', 9)).toBe('midday');
  });
});
