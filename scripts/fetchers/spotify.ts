import { CURRENCY_OF, COUNTRIES, type Country } from '../../src/lib/types';
import { parsePrice } from '../lib/parse-price';
import { currencyFromSymbol, pageFetcher, type Parsed } from './common';

const URLS = Object.fromEntries(COUNTRIES.map(c => [c, `https://www.spotify.com/${c === 'GB' ? 'uk' : c.toLowerCase()}/premium/`]));

/** İlk plan kartı Premium Bireysel; deneme sonrası fiyat secondaryPriceDescription'da. */
export function parse(html: string, c: Country): Parsed {
  const m = html.match(/"secondaryPriceDescription":"([^"]+)"/);
  if (!m) return null;
  const text = JSON.parse(`"${m[1]}"`);
  const amount = parsePrice(text);
  return amount === null ? null : { amount, currency: currencyFromSymbol(text) ?? CURRENCY_OF[c] };
}
export const fetcher = pageFetcher(URLS, parse);
