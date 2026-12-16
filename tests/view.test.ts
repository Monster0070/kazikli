import taxes from '../data/taxes.json';
import { describe, it, expect } from 'vitest';
import { productView, visibleProducts, type Data } from '../src/lib/view';

const e = (amount: number, currency: any, fetchedAt = '2026-12-16T00:00:00Z') => ({ amount, currency, source: 'https://x', fetchedAt });
const data: Data = {
  products: [
    { id: 'tel', name: 'Tel', category: 'telefon', kind: 'tax', unit: 'adet' },
    { id: 'abo', name: 'Abo', category: 'abonelik', kind: 'income', unit: 'ay' },
    { id: 'tek', name: 'Tek', category: 'x', kind: 'income', unit: 'ay' },
    { id: 'yavas', name: 'Yavaş', category: 'x', kind: 'income', unit: 'ay', maxAgeDays: 200 },
  ],
  prices: { tel: { TR: e(120, 'TRY'), DE: e(10, 'EUR', '2026-11-20T00:00:00Z') }, abo: { TR: e(100, 'TRY'), DE: e(5, 'EUR') }, tek: { TR: e(1, 'TRY') }, yavas: { TR: e(1, 'TRY', '2026-07-01T00:00:00Z') } },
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

it('stale threshold follows product maxAgeDays (Big Mac is published twice a year)', () => {
  expect(productView(data, 'yavas', now).rows[0].stale).toBe(false);
});
it('incomplete tax breakdowns are flagged so they are not compared as if complete', () => {
  const d2 = { ...data, taxes: { rules: { TR: data.taxes.rules.TR, DE: { telefon: [] } }, notes: { DE: { telefon: 'ayrıştırılmadı' } } } } as any;
  const v = productView(d2, 'tel', now);
  expect(v.rows.find(r => r.country === 'DE')!.taxIncomplete).toBe(true);
  expect(v.rows.find(r => r.country === 'TR')!.taxIncomplete).toBe(false);
});

function fuelRow(country: 'TR' | 'US', fetchedAt: string) {
  const product = { ...data.products[0], category: 'akaryakit' };
  const price = country === 'TR' ? e(60, 'TRY', fetchedAt) : e(1, 'USD', fetchedAt);
  const view = productView({
    ...data, products: [product], taxes: taxes as Data['taxes'],
    prices: { [product.id]: { [country]: price } },
  }, product.id, now);
  return view.rows.find(r => r.country === country)!;
}

it('withholds the breakdown when even one layer postdates the price', () => {
  const row = fuelRow('TR', '2026-09-14T00:00:00Z');
  expect(row.breakdown).toBeUndefined();
  expect(row.taxStatus).toBe('outdated');
  expect(row.taxShareFloor).toBeUndefined();
});

it('applies all layers on their effective date and rounds the complete share', () => {
  const row = fuelRow('TR', '2026-12-01T00:00:00Z');
  expect(row.taxStatus).toBe('complete');
  expect(row.taxShareFloor).toBe(41);
  expect(productView(data, 'tel', now).rows[0].taxShareFloor).toBe(17);
});

it('floors incomplete shares and keeps the legacy flag in sync', () => {
  const row = productView({
    ...data, taxes: { ...data.taxes, notes: { TR: { telefon: 'ÖTV ayrıştırılmadı.' } } },
  }, 'tel', now).rows[0];
  expect(row.taxStatus).toBe('incomplete');
  expect(row.taxIncomplete).toBe(true);
  expect(row.taxShareFloor).toBe(16);
});

it('marks US fuel as excluded while retaining the federal tax', () => {
  const row = fuelRow('US', '2026-12-16T00:00:00Z');
  expect(row.taxStatus).toBe('excluded');
  expect(row.breakdown?.base).toBeCloseTo(0.9514);
  expect(row.taxShareFloor).toBe(5);
});

it('uses explicit exclusions even when the note mentions missing taxes', () => {
  const row = productView({
    ...data, prices: { tel: { US: e(10, 'USD') } },
    taxes: { ...taxes as Data['taxes'], notes: { US: { telefon: 'Vergi ayrıştırılmadı.' } } },
  }, 'tel', now).rows.find(r => r.country === 'US')!;
  expect(row.taxStatus).toBe('excluded');
  expect(row.taxIncomplete).toBe(false);
});

it('incomplete breakdown labels the base slice as including unsplit taxes', () => {
  const d2 = { ...data, taxes: { rules: { TR: data.taxes.rules.TR }, notes: { TR: { telefon: 'gümrük ayrıştırılmadı' } } } } as any;
  const tr = productView(d2, 'tel', now).rows[0];
  expect(tr.breakdown!.slices[0]).toMatchObject({ key: 'base-rest', label: 'Vergisiz fiyat + ayrıştırılmayan vergiler' });
});
