import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Country, PriceTable, Rates } from '../src/lib/types';
import type { Fetcher } from './fetchers/common';
import { merge, type FetchResult } from './lib/merge';

const LIMIT = 4;

async function pool<T>(jobs: (() => Promise<T>)[], limit: number): Promise<T[]> {
  const out: T[] = new Array(jobs.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(limit, jobs.length) }, async () => {
    while (i < jobs.length) { const k = i++; out[k] = await jobs[k](); }
  }));
  return out;
}

export async function runUpdate(deps: {
  fetchers: Record<string, Fetcher>; fetchRates: () => Promise<Rates>; prev: PriceTable; prevRates: Rates; now: Date;
}): Promise<{ prices: PriceTable; rates: Rates; log: string[] }> {
  const jobs = Object.entries(deps.fetchers).flatMap(([productId, f]) =>
    f.countries.map((country: Country) => async (): Promise<FetchResult> => {
      try { return { productId, country, entry: await f.fetch(country) }; }
      catch (err) { return { productId, country, error: (err as Error).message }; }
    }));
  const results = await pool(jobs, LIMIT);
  const { table, log } = merge(deps.prev, results);
  let rates = deps.prevRates;
  try { const n = await deps.fetchRates(); rates = { ...n, perUnit: { ...deps.prevRates.perUnit, ...n.perUnit } }; } catch (err) { log.push(`kur: hata, eski kur korundu (${(err as Error).message})`); }
  log.push(`${results.filter(r => r.entry).length}/${results.length} fiyat çekildi`);
  return { prices: table, rates, log };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { FETCHERS, fetchRates } = await import('./fetchers/index');
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), 'utf8'));
  const write = (f: string, d: unknown) => writeFileSync(new URL(`../data/${f}`, import.meta.url), JSON.stringify(d, null, 1) + '\n');
  const r = await runUpdate({ fetchers: FETCHERS, fetchRates, prev: read('prices.json'), prevRates: read('rates.json'), now: new Date() });
  write('prices.json', r.prices);
  write('rates.json', r.rates);
  console.log(r.log.join('\n'));
}
