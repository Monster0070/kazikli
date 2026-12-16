import { it, expect } from 'vitest';
import { productView } from '../src/lib/view';
import { runUpdate } from '../scripts/update';
import { pct } from '../src/lib/format';

const e = (amount: number, currency: any) => ({ amount, currency, source: 's', fetchedAt: '2026-12-16T00:00:00Z' });
const now = new Date('2026-12-16T12:00:00Z');

it('fixed tax larger than the price gives no breakdown instead of a negative base', () => {
  const d: any = {
    products: [{ id: 'b', name: 'B', category: 'akaryakit', kind: 'tax', unit: 'L' }],
    prices: { b: { TR: e(10, 'TRY') } }, rates: { base: 'TRY', date: 'x', perUnit: { TRY: 1 }, source: 'r' },
    taxes: { rules: { TR: { akaryakit: [{ key: 'otv', label: 'ÖTV', fixed: 14.8, on: 'running', source: 's', validFrom: 'x' }] } }, notes: {} },
    wages: {},
  };
  expect(productView(d, 'b', now).rows[0].breakdown).toBeUndefined();
});

it('missing currency in new rates keeps the previous rate for it', async () => {
  const prev = { base: 'TRY', date: '2026-12-15', perUnit: { TRY: 1, EUR: 50, GEL: 15 }, source: 'r' } as any;
  const r = await runUpdate({ fetchers: {}, fetchRates: async () => ({ ...prev, date: '2026-12-16', perUnit: { TRY: 1, EUR: 51 } }), prev: {}, prevRates: prev, now });
  expect(r.rates.perUnit).toEqual({ TRY: 1, EUR: 51, GEL: 15 });
});

it('pct uses Turkish percent sign placement and a real minus', () => {
  expect(pct(117)).toBe('+%117');
  expect(pct(-73)).toBe('−%73');
});
