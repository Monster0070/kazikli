import { describe, it, expect } from 'vitest';
import { breakdown, type Layer } from '../src/lib/breakdown';

const L = (key: string, rate: number, on: 'base' | 'running' = 'running'): Layer =>
  ({ key, label: key, rate, on, source: 's', validFrom: '2026-01-01' });
const amt = (r: ReturnType<typeof breakdown>, key: string) => r.slices.find(s => s.key === key)!.amount;
const sum = (r: ReturnType<typeof breakdown>) => r.slices.reduce((a, s) => a + s.amount, 0);
const otv: Layer = { key: 'otv', label: 'ÖTV', on: 'running', source: 's', validFrom: 'x',
  brackets: [{ upTo: 100, rate: 0.25 }, { upTo: null, rate: 0.5 }] };

describe('breakdown', () => {
  it('single VAT', () => {
    const r = breakdown(120, [L('kdv', 0.2)]);
    expect(r.base).toBeCloseTo(100); expect(amt(r, 'kdv')).toBeCloseTo(20);
    expect(r.slices[0].key).toBe('base');
  });
  it('customs on base, then running ÖTV and VAT', () => {
    const r = breakdown(198, [L('gumruk', 0.1, 'base'), L('otv', 0.5), L('kdv', 0.2)]);
    expect(r.base).toBeCloseTo(100);
    expect(amt(r, 'gumruk')).toBeCloseTo(10);
    expect(amt(r, 'otv')).toBeCloseTo(55);
    expect(amt(r, 'kdv')).toBeCloseTo(33);
  });
  it('bracket edge picks lower bracket', () => {
    const r = breakdown(125, [otv]);
    expect(r.base).toBeCloseTo(100); expect(amt(r, 'otv')).toBeCloseTo(25);
  });
  it('upper bracket', () => {
    const r = breakdown(160, [otv]);
    expect(r.base).toBeCloseTo(106.67, 2);
  });
  it('fixed (maktu) amount then VAT', () => {
    const r = breakdown(132, [{ key: 'otv', label: 'ÖTV', fixed: 10, on: 'running', source: 's', validFrom: 'x' }, L('kdv', 0.2)]);
    expect(r.base).toBeCloseTo(100); expect(amt(r, 'otv')).toBeCloseTo(10); expect(amt(r, 'kdv')).toBeCloseTo(22);
  });
  it('slices always sum to retail', () => {
    for (const p of [50, 125, 130, 160, 999]) expect(sum(breakdown(p, [L('g', 0.1, 'base'), otv, L('kdv', 0.2)]))).toBeCloseTo(p, 2);
  });
  it('inclusive rate: share of the pre-VAT price after itself (sigara nispi ÖTV)', () => {
    // maktu 10, nispi %50 vergi dahil KDV-hariç fiyat üzerinden, KDV %20: base 40 → +10 → ÖTV-hariç 50 → nispi 50 → 100 → KDV 20
    const r = breakdown(120, [{ key: 'm', label: 'm', fixed: 10, on: 'running', source: 's', validFrom: 'x' },
      { key: 'n', label: 'n', rate: 0.5, on: 'inclusive', source: 's', validFrom: 'x' }, L('kdv', 0.2)]);
    expect(r.base).toBeCloseTo(40); expect(amt(r, 'n')).toBeCloseTo(50);
  });
  it('no layers means everything is base', () => {
    expect(breakdown(80, [])).toEqual({ base: 80, slices: [{ key: 'base', label: 'Vergisiz fiyat', amount: 80 }] });
  });
});

import taxes from '../data/taxes.json';
it('taxes.json: every layer has a source and every category resolves', () => {
  for (const [c, cats] of Object.entries((taxes as any).rules))
    for (const [k, layers] of Object.entries(cats as any))
      for (const l of layers as any[]) { expect(l.source, `${c}/${k}`).toMatch(/^https:\/\//); expect(l.validFrom).toBeTruthy(); }
  const tr = (taxes as any).rules.TR;
  expect(breakdown(100, tr.sigara).slices.reduce((a: number, s: any) => a + s.amount, 0)).toBeCloseTo(100);
});

it('bracket gap: picks the bracket with the smallest violation (no impossible base under a threshold at the higher rate)', () => {
  // 100@25% / sınırsız@50%, KDV %20. 160 hiçbir dilimle tam üretilemez: alt dilim base 106.67, üst dilim base 88.89
  const r = breakdown(160, [otv, L('kdv', 0.2)]);
  expect(r.base).toBeCloseTo(106.67, 2);
});
