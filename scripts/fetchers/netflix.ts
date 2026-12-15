import { COUNTRIES, type Currency } from '../../src/lib/types';
import { parsePrice } from '../lib/parse-price';
import { pageFetcher, type Parsed } from './common';

const URLS = Object.fromEntries(COUNTRIES.map(c => [c, `https://help.netflix.com/en/node/24926/${c.toLowerCase()}`]));
const CUR: Record<string, Currency> = { 'Turkish Lira': 'TRY', 'Euro': 'EUR', 'US Dollar': 'USD', 'British Pound': 'GBP', 'Pound Sterling': 'GBP', 'Georgian Lari': 'GEL' };

/** "Pricing (<para birimi>)" bölümündeki reklamsız "Standard" satırı. */
export function parse(html: string): Parsed {
  const text = html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\s+/g, ' ');
  const sec = text.match(/Pricing \(([^)]+)\)(.*)/);
  if (!sec) return null;
  const currency = CUR[sec[1].trim()];
  const line = sec[2].match(/Standard ?: ?([^A-Za-z]*[\d.,]+[^ ]*)/);
  const amount = line ? parsePrice(line[1]) : null;
  return currency && amount !== null ? { amount, currency } : null;
}
export const fetcher = pageFetcher(URLS, h => parse(h));
