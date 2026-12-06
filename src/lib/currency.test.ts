import { convertUsd, FALLBACK_RATES, formatMoney, parseEcbXml, showsLocalCurrency } from './currency';

const XML = `<?xml version="1.0" encoding="UTF-8"?>
<gesmes:Envelope><Cube><Cube time='2026-12-04'>
<Cube currency='USD' rate='1.2000'/>
<Cube currency='DKK' rate='7.4600'/>
<Cube currency='SEK' rate='11.0000'/>
</Cube></Cube></gesmes:Envelope>`;

describe('currency', () => {
  it('læser ECB-xml', () => {
    expect(parseEcbXml(XML)).toEqual({ EUR: 1, USD: 1.2, DKK: 7.46, SEK: 11 });
    expect(parseEcbXml('<html>fejl</html>')).toBeNull();
  });

  it('omregner dollar via euro', () => {
    const rates = parseEcbXml(XML)!;
    expect(convertUsd(1.2, 'DKK', rates)).toBeCloseTo(7.46);
    expect(convertUsd(1.2, 'EUR', rates)).toBeCloseTo(1);
    expect(convertUsd(5, 'USD', rates)).toBe(5);
    expect(convertUsd(1, 'SAR', rates)).toBeNull();
  });

  it('viser lokal valuta og falder tilbage til dollar', () => {
    const dkk = formatMoney(0.04, 'DKK', FALLBACK_RATES, 'da-DK');
    expect(dkk).toMatch(/kr/);
    expect(dkk).toMatch(/0,25/);
    expect(formatMoney(0.04, 'SAR', FALLBACK_RATES, 'en-US')).toBe('$0.04');
    expect(formatMoney(0.0001, 'USD', FALLBACK_RATES, 'en-US')).toBe('< $0.01');
    expect(showsLocalCurrency('SEK', FALLBACK_RATES)).toBe(true);
    expect(showsLocalCurrency('USD', FALLBACK_RATES)).toBe(false);
  });
});

describe('beløbsinterval', () => {
  const { formatMoneyRange: range } = jest.requireActual('./currency') as typeof import('./currency');
  it('skriver valutaen én gang', () => {
    expect(range(0.01, 0.03, 'USD', FALLBACK_RATES, 'en-US')).toBe('$0.01–0.03');
    const dkk = range(1, 3, 'DKK', FALLBACK_RATES, 'da-DK');
    expect(dkk.match(/kr/g)?.length).toBe(1);
    expect(dkk).toMatch(/^6,36–19,07/);
  });
});
