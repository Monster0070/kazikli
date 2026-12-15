import { describe, it, expect } from 'vitest';
import { runUpdate } from '../scripts/update';
import type { Fetcher } from '../scripts/fetchers/common';
import type { Rates, PriceEntry } from '../src/lib/types';

const rates: Rates = { base: 'TRY', date: '2026-12-01', perUnit: { TRY: 1 }, source: 'old' };
const e = (amount: number): PriceEntry => ({ amount, currency: 'EUR', source: 's', fetchedAt: '2026-12-16' });
const now = new Date('2026-12-16');

describe('runUpdate', () => {
  it('a throwing fetcher does not stop others and keeps old value', async () => {
    const fetchers: Record<string, Fetcher> = {
      a: { countries: ['DE', 'GR'], fetch: async c => { if (c === 'DE') throw new Error('x'); return e(2); } },
    };
    const r = await runUpdate({ fetchers, fetchRates: async () => rates, prev: { a: { DE: e(1) } }, prevRates: rates, now });
    expect(r.prices.a.DE!.amount).toBe(1);
    expect(r.prices.a.GR!.amount).toBe(2);
    expect(r.log.join()).toContain('a/DE');
  });
  it('rate failure returns previous rates', async () => {
    const r = await runUpdate({ fetchers: {}, fetchRates: async () => { throw new Error('down'); }, prev: {}, prevRates: rates, now });
    expect(r.rates).toBe(rates);
  });
  it('calls every country once with at most 4 in flight', async () => {
    let inFlight = 0, peak = 0, calls = 0;
    const f: Fetcher = { countries: ['TR', 'DE', 'US', 'GB', 'GR', 'BG', 'GE'], fetch: async () => {
      calls++; inFlight++; peak = Math.max(peak, inFlight); await new Promise(r => setTimeout(r, 5)); inFlight--; return e(1); } };
    await runUpdate({ fetchers: { a: f, b: f }, fetchRates: async () => rates, prev: {}, prevRates: rates, now });
    expect(calls).toBe(14);
    expect(peak).toBeLessThanOrEqual(4);
  });
});
