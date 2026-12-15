import type { Currency, Rates } from '../../src/lib/types';
import { get } from '../lib/http';

const URL = 'https://open.er-api.com/v6/latest/TRY';
const NEED: Currency[] = ['EUR', 'USD', 'GBP', 'GEL'];

export function parseRates(body: string): Rates {
  const d = JSON.parse(body);
  if (d.result !== 'success') throw new Error('kur API hatası');
  const perUnit: Rates['perUnit'] = { TRY: 1 };
  for (const c of NEED) if (d.rates[c]) perUnit[c] = 1 / d.rates[c];
  return { base: 'TRY', date: new Date(d.time_last_update_utc).toISOString().slice(0, 10), perUnit, source: 'https://www.exchangerate-api.com' };
}
export const fetchRates = async (): Promise<Rates> => parseRates(await get(URL));
