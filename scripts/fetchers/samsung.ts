import { CURRENCY_OF, type Country } from '../../src/lib/types';
import { pageFetcher, type Parsed } from './common';

const SLUG: Partial<Record<Country, string>> = { TR: 'tr', DE: 'de', GB: 'uk', GR: 'gr', BG: 'bg' };
const URLS = Object.fromEntries(Object.entries(SLUG).map(([c, s]) => [c, `https://www.samsung.com/${s}/smartphones/galaxy-s26/buy/`]));
const BASE_MODEL = 'SM-S942'; // Galaxy S26 (Plus/Ultra hariç)

/** Taban S26 model koduna ait en düşük liste fiyatı. */
export function parse(html: string, c: Country): Parsed {
  let min = Infinity;
  for (const m of html.matchAll(new RegExp(`"modelCode":"${BASE_MODEL}[^"]*"`, 'g'))) {
    const start = m.index! + m[0].length;
    const next = html.indexOf('"modelCode"', start);
    const p = html.slice(start, next < 0 ? start + 1500 : Math.min(next, start + 1500)).match(/"price":"?([\d.]+)/);
    if (p && Number(p[1]) > 0) min = Math.min(min, Number(p[1]));
  }
  return min < Infinity ? { amount: min, currency: CURRENCY_OF[c] } : null;
}
export const fetcher = pageFetcher(URLS, parse);
