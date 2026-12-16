import { breakdown, type Slice, type TaxData } from './breakdown';
import { cheapest, convert, diffPercent, hoursOfWork } from './money';
import { isStale } from './stale';
import { COUNTRIES, type Country, type PriceEntry, type PriceTable, type Product, type Rates, type Wages } from './types';

export interface Data { products: Product[]; prices: PriceTable; rates: Rates; taxes: TaxData; wages: Wages }

export interface Row {
  country: Country; local: PriceEntry | null; tryAmount: number | null; stale: boolean;
  breakdown?: { base: number; slices: Slice[] }; taxNote?: string; taxIncomplete?: boolean; hours?: number;
}

export function productView(d: Data, id: string, now: Date) {
  const product = d.products.find(p => p.id === id)!;
  const row = d.prices[id] ?? {};
  const rows: Row[] = COUNTRIES.map(country => {
    const local = row[country] ?? null;
    const r: Row = { country, local, tryAmount: local && convert(local.amount, local.currency, d.rates), stale: !!local && isStale(local.fetchedAt, now, product.maxAgeDays) };
    if (!local) return r;
    if (product.kind === 'tax') {
      const layers = d.taxes.rules[country]?.[product.category];
      if (layers) {
        const b = breakdown(local.amount, layers);
        if (b.base >= 0) r.breakdown = b; // maktu vergi fiyatı aşıyorsa veri tutarsız: döküm gösterme
      }
      r.taxNote = d.taxes.notes[country]?.[product.category];
      r.taxIncomplete = !!r.taxNote && /ayrıştırılmadı/.test(r.taxNote);
    } else {
      const w = d.wages[country];
      const wageTry = w?.hourly != null ? convert(w.hourly, w.currency, d.rates) : null;
      if (wageTry && r.tryAmount != null) r.hours = hoursOfWork(r.tryAmount, wageTry);
    }
    return r;
  });
  const tr = rows[0].tryAmount;
  const best = cheapest(row, d.rates);
  return {
    product, rows, cheapest: best,
    trDiffPercent: tr != null && best ? diffPercent(tr, best.country === 'TR' ? secondCheapest(rows) ?? tr : best.tryAmount) : null,
  };
}

/** TR en ucuzsa farkı bir sonraki en ucuzla kıyasla. */
function secondCheapest(rows: Row[]): number | null {
  const others = rows.filter(r => r.country !== 'TR' && r.tryAmount != null).map(r => r.tryAmount!);
  return others.length ? Math.min(...others) : null;
}

export const visibleProducts = (d: Data) =>
  d.products.filter(p => Object.keys(d.prices[p.id] ?? {}).length >= 2);
