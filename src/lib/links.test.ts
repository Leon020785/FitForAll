import { splitLinks } from './links';

describe('splitLinks', () => {
  it('gør rå adresser til links og fjerner tegnsætning bagefter', () => {
    expect(splitLinks('Se https://www.youtube.com/results?search_query=leg%20press.')).toEqual([
      { kind: 'text', text: 'Se ' },
      { kind: 'link', text: 'https://www.youtube.com/results?search_query=leg%20press', url: 'https://www.youtube.com/results?search_query=leg%20press' },
      { kind: 'text', text: '.' },
    ]);
  });

  it('forstår Markdown-links', () => {
    expect(splitLinks('Læs [Sundhedsstyrelsen](https://www.sst.dk) først')).toEqual([
      { kind: 'text', text: 'Læs ' },
      { kind: 'link', text: 'Sundhedsstyrelsen', url: 'https://www.sst.dk' },
      { kind: 'text', text: ' først' },
    ]);
  });

  it('lader tekst uden links være', () => {
    expect(splitLinks('Ingen links her')).toEqual([{ kind: 'text', text: 'Ingen links her' }]);
  });

  it('laver ikke andre slags adresser til links', () => {
    expect(splitLinks('javascript:alert(1) og ftp://x')).toEqual([{ kind: 'text', text: 'javascript:alert(1) og ftp://x' }]);
  });

  it('finder flere links', () => {
    const parts = splitLinks('https://a.dk og https://b.dk');
    expect(parts.filter((p) => p.kind === 'link').map((p) => p.text)).toEqual(['https://a.dk', 'https://b.dk']);
  });
});

describe('splitBold', () => {
  const { splitBold } = jest.requireActual('./links') as typeof import('./links');
  it('finder fed tekst', () => {
    expect(splitBold('Varede **70 min**. Godt')).toEqual([
      { text: 'Varede ', bold: false },
      { text: '70 min', bold: true },
      { text: '. Godt', bold: false },
    ]);
  });
  it('fjerner enlige stjerner', () => {
    expect(splitBold('Hej **verden')).toEqual([{ text: 'Hej verden', bold: false }]);
  });
});
