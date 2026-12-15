import type { Fetcher } from './common';
import { fetcher as apple } from './apple';
import { fetcher as samsung } from './samsung';
import { fetcher as spotify } from './spotify';
import { fetcher as netflix } from './netflix';
import { fetcher as bigmac } from './bigmac';

/** Otomatik güncellenen ürünler. Diğerleri data/manual-prices.json'da. */
export const FETCHERS: Record<string, Fetcher> = { iphone: apple, 'galaxy-s': samsung, spotify, netflix, bigmac };
export { fetchRates } from './rates';
