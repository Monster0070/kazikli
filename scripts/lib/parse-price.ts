/** Yerel biçimli fiyat metnini sayıya çevirir. Son ayırıcıdan sonra 1–2 hane varsa ondalıktır, diğerleri binlik. */
export function parsePrice(text: string): number | null {
  const m = text.match(/\d[\d.,\s  ]*/);
  if (!m) return null;
  const raw = m[0].replace(/[\s  ]/g, '').replace(/[.,]$/, '');
  const last = Math.max(raw.lastIndexOf('.'), raw.lastIndexOf(','));
  let n: number;
  if (last >= 0 && raw.length - last - 1 <= 2) {
    n = Number(raw.slice(0, last).replace(/[.,]/g, '') + '.' + raw.slice(last + 1));
  } else n = Number(raw.replace(/[.,]/g, ''));
  return Number.isFinite(n) ? n : null;
}
