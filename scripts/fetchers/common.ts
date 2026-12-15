import type { Country, Currency, PriceEntry } from '../../src/lib/types';
import { get } from '../lib/http';

/** date: kaynağın kendi veri tarihi (ISO); yoksa çekilme anı kullanılır. */
export type Parsed = { amount: number; currency: Currency; date?: string } | null;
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
      return { amount: p.amount, currency: p.currency, source: url, fetchedAt: p.date ? new Date(p.date).toISOString() : new Date().toISOString() };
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
