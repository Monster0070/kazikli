import type { Country, Currency, PriceEntry } from '../../src/lib/types';
import { get } from '../lib/http';
import type { Fetcher } from './common';

const URL = 'https://raw.githubusercontent.com/TheEconomist/big-mac-data/master/output-data/big-mac-full-index.csv';
// Endekste yalnız bu ülkeler var; Euro bölgesi ortalaması tek bir ülkenin fiyatı sayılmaz.
const ISO: Partial<Record<Country, string>> = { TR: 'TUR', US: 'USA', GB: 'GBR' };

export function parse(csv: string, c: Country): { amount: number; currency: Currency; date: string } | null {
  const iso = ISO[c];
  if (!iso) return null;
  let best: string[] | null = null;
  for (const line of csv.split('\n')) {
    const f = line.split(',');
    if (f[1] === iso && (!best || f[0] > best[0])) best = f;
  }
  return best ? { amount: Number(best[4]), currency: best[2] as Currency, date: best[0] } : null;
}

let csv: Promise<string> | null = null; // tek çalıştırmada bir kez indir

export const fetcher: Fetcher = {
  countries: Object.keys(ISO) as Country[],
  async fetch(c): Promise<PriceEntry> {
    const p = parse(await (csv ??= get(URL)), c);
    if (!p) throw new Error(`Big Mac verisi yok ${c}`);
    return { amount: p.amount, currency: p.currency, source: 'https://github.com/TheEconomist/big-mac-data', fetchedAt: new Date(p.date).toISOString() };
  },
};
