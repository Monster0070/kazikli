import { describe, it, expect } from 'vitest';
import { merge } from '../scripts/lib/merge';
import type { PriceEntry } from '../src/lib/types';

const e = (amount: number, currency: any = 'EUR', fetchedAt = '2026-12-01'): PriceEntry => ({ amount, currency, source: 's', fetchedAt });

describe('merge', () => {
  it('new success replaces old', () => {
    const r = merge({ x: { DE: e(100) } }, [{ productId: 'x', country: 'DE', entry: e(110, 'EUR', '2026-12-16') }]);
    expect(r.table.x.DE).toEqual(e(110, 'EUR', '2026-12-16'));
  });
  it('error keeps old entry and logs', () => {
    const r = merge({ x: { DE: e(100) } }, [{ productId: 'x', country: 'DE', error: 'boom' }]);
    expect(r.table.x.DE).toEqual(e(100));
    expect(r.log.join()).toContain('boom');
  });
  it('rejects outlier', () => {
    const r1 = merge({ x: { DE: e(100) } }, [{ productId: 'x', country: 'DE', entry: e(160) }]);
    expect(r1.table.x.DE!.amount).toBe(100);
    expect(r1.log.join()).toContain('aykırı');
    const r2 = merge({ x: { DE: e(100) } }, [{ productId: 'x', country: 'DE', entry: e(140) }]);
    expect(r2.table.x.DE!.amount).toBe(140);
  });
  it('first value always accepted', () => {
    expect(merge({}, [{ productId: 'x', country: 'DE', entry: e(5) }]).table.x.DE!.amount).toBe(5);
  });
  it('currency change skips outlier check', () => {
    expect(merge({ x: { BG: e(100, 'TRY') } }, [{ productId: 'x', country: 'BG', entry: e(10, 'EUR') }]).table.x.BG!.amount).toBe(10);
  });
  it('does not mutate prev', () => {
    const prev = { x: { DE: e(100) } };
    merge(prev, [{ productId: 'x', country: 'DE', entry: e(110) }]);
    expect(prev.x.DE.amount).toBe(100);
  });
});

describe('merge: confirmed big jump', () => {
  it('accepts a >50% jump once the same value is seen on two consecutive runs', () => {
    const r1 = merge({ x: { TR: e(150, 'TRY') } }, [{ productId: 'x', country: 'TR', entry: e(230, 'TRY') }]);
    expect(r1.table.x.TR!.amount).toBe(150);
    const r2 = merge(r1.table, [{ productId: 'x', country: 'TR', entry: e(230, 'TRY') }]);
    expect(r2.table.x.TR!.amount).toBe(230);
    expect(r2.table.x.TR!.rejected).toBeUndefined();
  });
});
