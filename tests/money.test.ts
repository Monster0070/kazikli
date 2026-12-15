import { describe, it, expect } from 'vitest';
import { convert, cheapest, diffPercent, hoursOfWork } from '../src/lib/money';
import type { Rates, PriceEntry } from '../src/lib/types';

const rates: Rates = { base: 'TRY', date: '2026-12-16', perUnit: { TRY: 1, EUR: 40, USD: 35 }, source: 'x' };
const e = (amount: number, currency: any): PriceEntry => ({ amount, currency, source: 's', fetchedAt: '2026-12-16' });

describe('money', () => {
  it('convert to TRY', () => {
    expect(convert(10, 'EUR', rates)).toBe(400);
    expect(convert(1, 'TRY', rates)).toBe(1);
  });
  it('convert returns null for unknown currency', () => {
    expect(convert(5, 'GEL', rates)).toBeNull();
  });
  it('cheapest ignores missing', () => {
    expect(cheapest({ TR: e(500, 'TRY'), DE: e(10, 'EUR'), GE: e(1, 'GEL') }, rates))
      .toEqual({ country: 'DE', tryAmount: 400 });
    expect(cheapest({ GE: e(1, 'GEL') }, rates)).toBeNull();
    expect(cheapest({}, rates)).toBeNull();
  });
  it('diffPercent', () => expect(diffPercent(150, 100)).toBe(50));
  it('hoursOfWork', () => expect(hoursOfWork(100, 25)).toBe(4));
});
