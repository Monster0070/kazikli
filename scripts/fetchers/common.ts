import type { Country, Currency, PriceEntry } from '../../src/lib/types';
import { get } from '../lib/http';

export type Parsed = { amount: number; currency: Currency } | null;
export interface Fetcher { countries: Country[]; fetch: (c: Country) => Promise<PriceEntry> }

/** URL'si ülkeye göre değişen tek sayfalık kaynaktan fetcher üretir. */
export function pageFetcher(urls: Partial<Record<Country, string>>, parse: (body: string, c: Country) => Parsed): Fetcher {
  return {
    countries: Object.keys(urls) as Country[],
    async fetch(c) {
      const url = urls[c];
      if (!url) throw new Error(`desteklenmeyen ülke ${c}`);
      const p = parse(await get(url), c);
      if (!p) throw new Error(`fiyat bulunamadı ${url}`);
      return { ...p, source: url, fetchedAt: new Date().toISOString() };
    },
  };
}

export function currencyFromSymbol(text: string): Currency | null {
  if (/₺|TL|TRY/.test(text)) return 'TRY';
  if (/€|EUR/.test(text)) return 'EUR';
  if (/£|GBP/.test(text)) return 'GBP';
  if (/₾|GEL/.test(text)) return 'GEL';
  if (/\$|USD/.test(text)) return 'USD';
  return null;
}
