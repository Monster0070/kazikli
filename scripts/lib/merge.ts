import type { Country, PriceEntry, PriceTable } from '../../src/lib/types';

export type FetchResult = { productId: string; country: Country; entry?: PriceEntry; error?: string };

const MAX_JUMP = 0.5;

/** Yeni çekilen fiyatları eskilerin üstüne yazar; hata ya da aykırı değerde eskisini korur. */
export function merge(prev: PriceTable, results: FetchResult[]): { table: PriceTable; log: string[] } {
  const table: PriceTable = structuredClone(prev);
  const log: string[] = [];
  for (const { productId, country, entry, error } of results) {
    const tag = `${productId}/${country}`;
    if (!entry) { log.push(`${tag}: hata, eski değer korundu (${error ?? 'bilinmiyor'})`); continue; }
    const old = table[productId]?.[country];
    if (old && old.currency === entry.currency && Math.abs(entry.amount - old.amount) / old.amount > MAX_JUMP
        && old.rejected !== entry.amount) {
      // Aynı değer bir sonraki çalıştırmada da gelirse gerçek zam sayılıp kabul edilir.
      table[productId]![country] = { ...old, rejected: entry.amount };
      log.push(`${tag}: aykırı değer ${entry.amount} (önceki ${old.amount}), reddedildi; yarın da gelirse kabul edilecek`);
      continue;
    }
    (table[productId] ??= {})[country] = entry;
  }
  return { table, log };
}
