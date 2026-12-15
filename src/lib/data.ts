import products from '../../data/products.json';
import auto from '../../data/prices.json';
import manual from '../../data/manual-prices.json';
import rates from '../../data/rates.json';
import taxes from '../../data/taxes.json';
import wages from '../../data/wages.json';
import type { Data } from './view';
import type { PriceTable } from './types';

/** Elle girilen ve otomatik fiyatları birleştirir; aynı hücrede otomatik öncelikli. */
export function loadAll(): Data {
  const prices: PriceTable = structuredClone(manual as PriceTable);
  for (const [id, row] of Object.entries(auto as PriceTable)) prices[id] = { ...(prices[id] ?? {}), ...row };
  return { products, prices, rates, taxes, wages } as unknown as Data;
}
