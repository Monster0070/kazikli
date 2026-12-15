import type { Country, Currency } from '../../src/lib/types';
import { pageFetcher, type Parsed } from './common';

// fuel-prices.eu (CC BY 4.0): AB ülkeleri için AB Komisyonu Weekly Oil Bulletin, İngiltere için resmi Fuel Finder verisi.
const URLS: Partial<Record<Country, string>> = {
  DE: 'https://www.fuel-prices.eu/Germany/?format=json',
  GR: 'https://www.fuel-prices.eu/Greece/?format=json',
  BG: 'https://www.fuel-prices.eu/Bulgaria/?format=json',
  GB: 'https://www.fuel-prices.eu/live/uk/?format=json',
};
// İngiltere'de standart 95 oktan kurşunsuz E10'dur; AB bülteninde Euro-super 95 = E5.
const CODE: Partial<Record<Country, string>> = { GB: 'E10' };

export function parse(body: string, c: Country): Parsed {
  const fp = JSON.parse(body)?.fp;
  const prices: { fuel_code?: string; value?: number; currency?: string }[] = fp?.prices ?? [];
  const p = prices.find(x => x.fuel_code === (CODE[c] ?? 'E5') && typeof x.value === 'number');
  return p ? { amount: p.value!, currency: p.currency as Currency, ...(fp.updated ? { date: fp.updated } : {}) } : null;
}
export const fetcher = pageFetcher(URLS, parse);
