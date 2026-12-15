import type { Country, Currency, PriceRow, Rates } from './types';

/** Tutarı TRY'ye çevirir; kur bilinmiyorsa null. */
export function convert(amount: number, from: Currency, rates: Rates): number | null {
  if (from === 'TRY') return amount;
  const r = rates.perUnit[from];
  return r ? amount * r : null;
}

export function cheapest(row: PriceRow, rates: Rates): { country: Country; tryAmount: number } | null {
  let best: { country: Country; tryAmount: number } | null = null;
  for (const [c, entry] of Object.entries(row) as [Country, NonNullable<PriceRow[Country]>][]) {
    const t = convert(entry.amount, entry.currency, rates);
    if (t === null) continue;
    if (!best || t < best.tryAmount) best = { country: c, tryAmount: t };
  }
  return best;
}

export const diffPercent = (trAmountTry: number, otherTry: number): number =>
  ((trAmountTry - otherTry) / otherTry) * 100;

export const hoursOfWork = (amount: number, hourlyWage: number): number => amount / hourlyWage;
