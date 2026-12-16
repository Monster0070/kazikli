import type { Currency } from './types';
export const money = (n: number, c: Currency) =>
  new Intl.NumberFormat('tr-TR', { style: 'currency', currency: c, maximumFractionDigits: n >= 1000 ? 0 : 2 }).format(n);
export const pct = (n: number) => `${n > 0 ? '+' : n < 0 ? '−' : ''}%${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }).format(Math.abs(n))}`;
export const num = (n: number, d = 1) => new Intl.NumberFormat('tr-TR', { maximumFractionDigits: d }).format(n);
export const date = (iso: string) => new Intl.DateTimeFormat('tr-TR', { dateStyle: 'medium' }).format(new Date(iso));
/** Makine-okur URL'leri insan sayfasına çevirir. */
export const human = (url: string) => url.replace(/\?format=json$/, '');
export const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };
