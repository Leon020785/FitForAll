/**
 * Omregning af AI-priser (USD) til brugerens egen valuta.
 * Kurser er ECB's referencekurser: "1 EUR = x valuta". Ren logik uden telefon-afhængigheder.
 */
export type Rates = Record<string, number>;

/** Indbyggede ECB-kurser fra 31. december 2025 – bruges kun, hvis dagens kurs ikke kan hentes. */
export const FALLBACK_RATES: Rates = {
  EUR: 1,
  USD: 1.175,
  JPY: 184.09,
  CZK: 24.237,
  DKK: 7.4689,
  GBP: 0.8726,
  HUF: 385.15,
  PLN: 4.221,
  RON: 5.0968,
  SEK: 10.8215,
  CHF: 0.9314,
  ISK: 147.2,
  NOK: 11.843,
  TRY: 50.4838,
  AUD: 1.7581,
  BRL: 6.4364,
  CAD: 1.6088,
  CNY: 8.2262,
  HKD: 9.1464,
  IDR: 19640.83,
  ILS: 3.7471,
  INR: 105.5965,
  KRW: 1696.94,
  MXN: 21.118,
  MYR: 4.7682,
  NZD: 2.038,
  PHP: 69.266,
  SGD: 1.5105,
  THB: 37.218,
  ZAR: 19.4439,
};

/** Læser ECB's eurofxref-daily.xml. Returnerer null, hvis filen ikke ser rigtig ud. */
export function parseEcbXml(xml: string): Rates | null {
  const rates: Rates = { EUR: 1 };
  const re = /currency=['"]([A-Z]{3})['"]\s+rate=['"]([0-9.]+)['"]/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml))) {
    const rate = Number(m[2]);
    if (Number.isFinite(rate) && rate > 0) rates[m[1]] = rate;
  }
  return rates.USD ? rates : null;
}

/** USD → valuta. null, hvis vi ikke har kurs for valutaen. */
export function convertUsd(usd: number, currency: string, rates: Rates): number | null {
  if (currency === 'USD') return usd;
  const to = rates[currency];
  const from = rates.USD;
  if (!to || !from) return null;
  return (usd / from) * to;
}

/**
 * "0,27 kr." i brugerens valuta. Mangler kursen, vises dollar.
 * Beløb over 0 men under det mindste viste beløb vises som "< 0,01 kr.", så det aldrig ligner gratis.
 */
export function formatMoney(usd: number, currency: string, rates: Rates, locale: string): string {
  const converted = convertUsd(usd, currency, rates);
  const code = converted === null ? 'USD' : currency;
  const value = converted ?? usd;
  const fmt = (n: number) => {
    try {
      return new Intl.NumberFormat(locale, { style: 'currency', currency: code, minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n);
    } catch {
      return `${n.toFixed(2)} ${code}`;
    }
  };
  if (value > 0 && value < 0.01) return `< ${fmt(0.01)}`;
  return fmt(value);
}

/** Viser vi en anden valuta end dollar? Så skriver vi dollar-beløbet ved siden af, fordi regningen kommer i dollar. */
export function showsLocalCurrency(currency: string, rates: Rates): boolean {
  return currency !== 'USD' && convertUsd(1, currency, rates) !== null;
}

/** "0,07–0,20 kr." / "$0.01–0.03" – valutaen skrives kun én gang. */
export function formatMoneyRange(lowUsd: number, highUsd: number, currency: string, rates: Rates, locale: string): string {
  const hi = formatMoney(highUsd, currency, rates, locale);
  const code = convertUsd(1, currency, rates) === null ? 'USD' : currency;
  const num = (usd: number) => {
    const v = code === 'USD' ? usd : (convertUsd(usd, code, rates) ?? usd);
    return new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v);
  };
  const hiNum = num(highUsd);
  if (!hi.includes(hiNum) || hi.startsWith('<')) return `${formatMoney(lowUsd, currency, rates, locale)}–${hi}`;
  return hi.replace(hiNum, `${num(lowUsd)}–${hiNum}`);
}
