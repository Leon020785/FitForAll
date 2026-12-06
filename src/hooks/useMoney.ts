import * as Localization from 'expo-localization';
import { useCallback, useEffect, useState } from 'react';

import { getValue, setValue } from '@/lib/db';
import { FALLBACK_RATES, formatMoney, formatMoneyRange, parseEcbXml, showsLocalCurrency, type Rates } from '@/lib/currency';
import { getNumberLocale } from '@/lib/format';

/** ECB's officielle dagskurser. Appen sender intet om brugeren – den henter kun en offentlig fil. */
const ECB_URL = 'https://www.ecb.europa.eu/stats/eurofxref/eurofxref-daily.xml';
const KEY = 'fx_rates';
const DAY_MS = 24 * 60 * 60 * 1000;

let memory: Rates | null = null;
let loading: Promise<Rates> | null = null;

/** Telefonens valuta ud fra region, fx DKK i Danmark og SEK i Sverige. */
export function phoneCurrency(): string {
  try {
    return Localization.getLocales()[0]?.currencyCode ?? 'USD';
  } catch {
    return 'USD';
  }
}

async function loadRates(): Promise<Rates> {
  let cached: { fetched: number; rates: Rates } | null = null;
  try {
    const raw = await getValue(KEY);
    cached = raw ? JSON.parse(raw) : null;
  } catch {
    cached = null;
  }
  if (cached?.rates?.USD && Date.now() - cached.fetched < DAY_MS) return cached.rates;
  try {
    const res = await fetch(ECB_URL);
    const rates = res.ok ? parseEcbXml(await res.text()) : null;
    if (rates) {
      await setValue(KEY, JSON.stringify({ fetched: Date.now(), rates }));
      return rates;
    }
  } catch {
    // Ingen net: brug sidste kendte eller indbyggede kurser.
  }
  return cached?.rates?.USD ? cached.rates : FALLBACK_RATES;
}

/** Formaterer dollar-beløb i brugerens valuta. `withUsd` tilføjer "(≈ $0,04)", fordi regningen kommer i dollar. */
export function useMoney() {
  const [rates, setRates] = useState<Rates>(memory ?? FALLBACK_RATES);
  useEffect(() => {
    if (memory) return;
    loading ??= loadRates();
    let alive = true;
    loading.then((r) => {
      memory = r;
      if (alive) setRates(r);
    });
    return () => {
      alive = false;
    };
  }, []);

  const currency = phoneCurrency();
  const locale = getNumberLocale();
  const money = useCallback(
    (usd: number, withUsd = false) => {
      const local = formatMoney(usd, currency, rates, locale);
      if (!withUsd || !showsLocalCurrency(currency, rates)) return local;
      return `${local} (≈ ${formatMoney(usd, 'USD', rates, locale)})`;
    },
    [currency, rates, locale],
  );
  /** Interval, fx "0,07–0,20 kr." */
  const range = useCallback(
    (lowUsd: number, highUsd: number) => formatMoneyRange(lowUsd, highUsd, currency, rates, locale),
    [currency, rates, locale],
  );
  return Object.assign(money, { range });
}
