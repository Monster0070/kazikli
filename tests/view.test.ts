import { describe, it, expect } from 'vitest';
import { productView, visibleProducts, type Data } from '../src/lib/view';

const e = (amount: number, currency: any, fetchedAt = '2026-12-16T00:00:00Z') => ({ amount, currency, source: 'https://x', fetchedAt });
const data: Data = {
  products: [
    { id: 'tel', name: 'Tel', category: 'telefon', kind: 'tax', unit: 'adet' },
    { id: 'abo', name: 'Abo', category: 'abonelik', kind: 'income', unit: 'ay' },
    { id: 'tek', name: 'Tek', category: 'x', kind: 'income', unit: 'ay' },
  ],
  prices: { tel: { TR: e(120, 'TRY'), DE: e(10, 'EUR', '2026-11-20T00:00:00Z') }, abo: { TR: e(100, 'TRY'), DE: e(5, 'EUR') }, tek: { TR: e(1, 'TRY') } },
  rates: { base: 'TRY', date: '2026-12-16', perUnit: { TRY: 1, EUR: 40 }, source: 'r' },
  taxes: { rules: { TR: { telefon: [{ key: 'kdv', label: 'KDV', rate: 0.2, on: 'running', source: 's', validFrom: 'x' }] } }, notes: {} },
  wages: { TR: { hourly: 50, currency: 'TRY', source: 's', validFrom: 'x' }, DE: { hourly: 10, currency: 'EUR', source: 's', validFrom: 'x' } } as any,
};
const now = new Date('2026-12-16T12:00:00Z');

describe('productView', () => {
  it('tax product: breakdown sums to local price, missing country is null, old entry stale', () => {
    const v = productView(data, 'tel', now);
    const tr = v.rows.find(r => r.country === 'TR')!;
    expect(tr.breakdown!.slices.reduce((a, s) => a + s.amount, 0)).toBeCloseTo(120);
    expect(v.rows.find(r => r.country === 'US')!.local).toBeNull();
    expect(v.rows.find(r => r.country === 'DE')!.stale).toBe(true);
    expect(v.cheapest).toEqual({ country: 'TR', tryAmount: 120 });
    expect(v.trDiffPercent).toBeCloseTo(-70);
  });
  it('income product: hours filled, no breakdown', () => {
    const v = productView(data, 'abo', now);
    const tr = v.rows.find(r => r.country === 'TR')!;
    expect(tr.hours).toBeCloseTo(2);
    expect(v.rows.find(r => r.country === 'DE')!.hours).toBeCloseTo(0.5);
    expect(tr.breakdown).toBeUndefined();
  });
  it('products with fewer than 2 priced countries are hidden', () => {
    expect(visibleProducts(data).map(p => p.id)).toEqual(['tel', 'abo']);
  });
});
