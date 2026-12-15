import { describe, it, expect } from 'vitest';
import products from '../data/products.json';
import { COUNTRIES, CURRENCY_OF } from '../src/lib/types';

describe('products.json', () => {
  it('has 12 well-formed products with unique ids', () => {
    expect(products).toHaveLength(12);
    const ids = new Set(products.map((p: any) => p.id));
    expect(ids.size).toBe(products.length);
    for (const p of products as any[]) {
      expect(typeof p.name).toBe('string');
      expect(typeof p.category).toBe('string');
      expect(typeof p.unit).toBe('string');
      expect(['tax', 'income']).toContain(p.kind);
    }
  });
  it('every country has a currency', () => {
    expect(COUNTRIES).toHaveLength(7);
    for (const c of COUNTRIES) expect(CURRENCY_OF[c]).toBeTruthy();
  });
});

import { COUNTRY_LOC } from '../src/lib/types';
it('locative suffix follows Turkish vowel/consonant harmony', () => {
  expect(COUNTRY_LOC.US).toBe("ABD'de");
  expect(COUNTRY_LOC.GB).toBe("Birleşik Krallık'ta");
  expect(COUNTRY_LOC.DE).toBe("Almanya'da");
});
