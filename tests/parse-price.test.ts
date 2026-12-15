import { it, expect } from 'vitest';
import { parsePrice } from '../scripts/lib/parse-price';

it('parsePrice locales', () => {
  const cases: [string, number | null][] = [
    ['1.299,00 ₺', 1299], ['₺64.999', 64999], ['£1,299.00', 1299], ['$999', 999],
    ['1 299,00 лв.', 1299], ['49,90 €', 49.9], ['₾ 3.15', 3.15], ['abc', null],
    ['1 299,99 €', 1299.99], ['€1.049', 1049], ['US$12.99/month', 12.99],
  ];
  for (const [s, n] of cases) expect(parsePrice(s), s).toBe(n);
});
