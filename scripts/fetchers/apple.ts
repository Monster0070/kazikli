import { CURRENCY_OF, type Country } from '../../src/lib/types';
import { pageFetcher, type Parsed } from './common';

const URLS: Partial<Record<Country, string>> = {
  US: 'https://www.apple.com/shop/buy-iphone/iphone-17',
  TR: 'https://www.apple.com/tr/shop/buy-iphone/iphone-17',
  DE: 'https://www.apple.com/de/shop/buy-iphone/iphone-17',
  GB: 'https://www.apple.com/uk/shop/buy-iphone/iphone-17',
};
const CUR_BY_SYMBOL: Record<string, Country> = { 'TL': 'TR', '€': 'DE', '£': 'GB', '$': 'US' };

/** Sayfadaki en düşük raw_amount = en düşük kapasiteli modelin fiyatı. */
export function parse(html: string): Parsed {
  const nums = [...html.matchAll(/"amount":"([^"]+)","raw_amount":"([\d.]+)"/g)];
  if (!nums.length) return null;
  const min = nums.reduce((a, m) => (Number(m[2]) < Number(a[2]) ? m : a));
  const sym = Object.keys(CUR_BY_SYMBOL).find(s => min[1].includes(s));
  return sym ? { amount: Number(min[2]), currency: CURRENCY_OF[CUR_BY_SYMBOL[sym]] } : null;
}
export const fetcher = pageFetcher(URLS, h => parse(h));
