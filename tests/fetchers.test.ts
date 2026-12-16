import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as apple from '../scripts/fetchers/apple';
import * as samsung from '../scripts/fetchers/samsung';
import * as spotify from '../scripts/fetchers/spotify';
import * as netflix from '../scripts/fetchers/netflix';
import * as bigmac from '../scripts/fetchers/bigmac';
import { parseRates } from '../scripts/fetchers/rates';

const fx = (n: string) => readFileSync(new URL(`./fixtures/${n}`, import.meta.url), 'utf8');

describe('fetcher parsers (fixtures saved 2026-12-16)', () => {
  it('apple: lowest capacity price', () => {
    expect(apple.parse(fx('apple-tr.html'))).toEqual({ amount: 99999, currency: 'TRY' });
    expect(apple.parse(fx('apple-de.html'))).toEqual({ amount: 1099, currency: 'EUR' });
    expect(apple.parse(fx('apple-uk.html'))!.amount).toBe(899);
    expect(apple.parse('<html></html>')).toBeNull();
  });
  it('samsung: lowest price of base S26 model', () => {
    expect(samsung.parse(fx('samsung-tr.html'), 'TR')!.amount).toBe(86999);
    expect(samsung.parse(fx('samsung-de.html'), 'DE')!.amount).toBe(1099);
    expect(samsung.parse('', 'DE')).toBeNull();
  });
  it('spotify: individual price after trial, page currency', () => {
    expect(spotify.parse(fx('spotify-tr.html'), 'TR')).toEqual({ amount: 115, currency: 'TRY' });
    expect(spotify.parse(fx('spotify-us.html'), 'US')).toEqual({ amount: 12.99, currency: 'USD' });
    expect(spotify.parse(fx('spotify-ge.html'), 'GE')).toEqual({ amount: 5.49, currency: 'USD' });
    expect(spotify.parse(fx('spotify-bg.html'), 'BG')).toEqual({ amount: 5.62, currency: 'EUR' });
  });
  it('netflix: Standard (ad-free) with currency from the Pricing header', () => {
    expect(netflix.parse(fx('netflix-tr.html'))).toEqual({ amount: 389.99, currency: 'TRY' });
    expect(netflix.parse(fx('netflix-de.html'))).toEqual({ amount: 15.99, currency: 'EUR' });
    expect(netflix.parse(fx('netflix-us.html'))).toEqual({ amount: 19.99, currency: 'USD' });
  });
  it('bigmac: latest row per country, none for DE (euro area) and GE', () => {
    expect(bigmac.parse(fx('bigmac.csv'), 'TR')).toEqual({ amount: 325, currency: 'TRY', date: '2026-07-01' });
    expect(bigmac.parse(fx('bigmac.csv'), 'DE')).toBeNull(); // Euro bölgesi ortalaması Almanya sayılmaz
    expect(bigmac.parse(fx('bigmac.csv'), 'GE')).toBeNull();
  });
  it('rates: inverts TRY-based API rates', () => {
    const r = parseRates(fx('rates.json'));
    expect(r.perUnit.EUR).toBeCloseTo(1 / 0.018168, 3);
    expect(r.perUnit.GEL).toBeCloseTo(1 / 0.050544, 3);
    expect(r.date).toBe('2026-12-15');
  });
});

import * as fuel from '../scripts/fetchers/fuel';
describe('fuel (fuel-prices.eu, CC BY 4.0)', () => {
  it('EU weekly Euro 95 average', () => {
    expect(fuel.parse(fx('fuel-Germany.json'), 'DE')).toEqual({ amount: 1.933, currency: 'EUR', date: '2026-12-07T00:00:00+00:00' });
    expect(fuel.parse(fx('fuel-Bulgaria.json'), 'BG')!.amount).toBe(1.427);
  });
  it('UK uses E10 (standard 95 unleaded)', () => {
    expect(fuel.parse(fx('fuel-uk.json'), 'GB')).toMatchObject({ amount: 1.487, currency: 'GBP' });
  });
  it('missing price → null', () => expect(fuel.parse('{"fp":{"prices":[]}}', 'DE')).toBeNull());
});

it('bigmac CSV is downloaded once per run for all countries', async () => {
  const http = await import('../scripts/lib/http');
  const { vi } = await import('vitest');
  const spy = vi.spyOn(http, 'get').mockResolvedValue(fx('bigmac.csv'));
  const { fetcher } = await import('../scripts/fetchers/bigmac');
  await Promise.all(fetcher.countries.map(c => fetcher.fetch(c)));
  expect(spy).toHaveBeenCalledTimes(1);
  spy.mockRestore();
});
