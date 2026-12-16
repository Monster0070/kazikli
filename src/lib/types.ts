export type Country = 'TR' | 'DE' | 'US' | 'GB' | 'GR' | 'BG' | 'GE';
export const COUNTRIES: Country[] = ['TR', 'DE', 'US', 'GB', 'GR', 'BG', 'GE'];

export const COUNTRY_NAME: Record<Country, string> = {
  TR: 'Türkiye', DE: 'Almanya', US: 'ABD', GB: 'Birleşik Krallık',
  GR: 'Yunanistan', BG: 'Bulgaristan', GE: 'Gürcistan',
};

// Bulgaristan 1 Ocak 2026'da euroya geçti.
export type Currency = 'TRY' | 'EUR' | 'USD' | 'GBP' | 'GEL';
export const CURRENCY_OF: Record<Country, Currency> = {
  TR: 'TRY', DE: 'EUR', US: 'USD', GB: 'GBP', GR: 'EUR', BG: 'EUR', GE: 'GEL',
};

export type ProductKind = 'tax' | 'income';
export interface Product {
  id: string; name: string; category: string; kind: ProductKind; unit: string; note?: string;
  /** verinin kaç günden sonra eski sayılacağı (varsayılan 14) */
  maxAgeDays?: number;
}

export interface PriceEntry {
  amount: number; currency: Currency; source: string; fetchedAt: string;
  /** reddedilen aykırı değer; aynısı tekrar gelirse kabul edilir */
  rejected?: number;
}
export type PriceRow = Partial<Record<Country, PriceEntry>>;
export type PriceTable = Record<string, PriceRow>;

/** perUnit[X] = 1 birim X kaç TRY eder */
export interface Rates {
  base: 'TRY'; date: string; perUnit: Partial<Record<Currency, number>>; source: string;
}

export interface Wage {
  /** brüt saatlik asgari ücret; yoksa null */
  hourly: number | null; currency: Currency; source: string; validFrom: string; note?: string;
}
export type Wages = Record<Country, Wage>;

/** "-de/-da/-te/-ta" bulunma hali; arayüz cümleleri için. */
export const COUNTRY_LOC: Record<Country, string> = {
  TR: "Türkiye'de", DE: "Almanya'da", US: "ABD'de", GB: "Birleşik Krallık'ta",
  GR: "Yunanistan'da", BG: "Bulgaristan'da", GE: "Gürcistan'da",
};
