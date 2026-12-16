import type { Country } from './types';

interface LayerBase { key: string; label: string; /** inclusive: oran, katmanın kendisi dahil KDV-öncesi tutarın payıdır (amount = running·r/(1-r)). */
  on: 'base' | 'running' | 'inclusive'; source: string; validFrom: string; note?: string }
/** Oransal (rate) ya da maktu (fixed, birim başına sabit tutar, yerel para) katman. */
export interface TaxLayer extends LayerBase { rate?: number; fixed?: number }
/** matrah <= upTo olan ilk dilim uygulanır; upTo null = sınırsız. */
export interface Bracket { upTo: number | null; rate: number }
export interface BracketLayer extends LayerBase { brackets: Bracket[] }
export type Layer = TaxLayer | BracketLayer;
export type TaxRules = Partial<Record<Country, Record<string, Layer[]>>>;
export interface TaxData {
  rules: TaxRules;
  notes: Partial<Record<Country, Record<string, string>>>;
  excludedFromPrice?: Partial<Record<Country, string[]>>;
}
export interface Slice { key: string; label: string; amount: number }

const isBracket = (l: Layer): l is BracketLayer => 'brackets' in l;

/** Verilen tabandan ileri doğru katman tutarlarını hesaplar; dilimli katmanlarda choice[i]'inci dilimin oranını kullanır. */
function forward(base: number, layers: Layer[], choice: number[]) {
  let running = base, bi = 0;
  const amounts: number[] = [], matrah: number[] = [];
  for (const l of layers) {
    let a: number;
    if (isBracket(l)) {
      matrah.push(running);
      a = l.brackets[choice[bi++]].rate * running;
    } else if (l.fixed !== undefined) a = l.fixed;
    else if (l.on === 'inclusive') a = running * (l.rate ?? 0) / (1 - (l.rate ?? 0));
    else a = (l.rate ?? 0) * (l.on === 'base' ? base : running);
    amounts.push(a);
    running += a;
  }
  return { total: running, amounts, matrah };
}

function* combos(sizes: number[]): Generator<number[]> {
  if (!sizes.length) { yield []; return; }
  for (let i = 0; i < sizes[0]; i++) for (const rest of combos(sizes.slice(1))) yield [i, ...rest];
}

/** Perakende fiyattan vergisiz tabanı geri çözer ve katmanlara ayırır. Dilimlerin toplamı = retail. */
export function breakdown(retail: number, layers: Layer[]): { base: number; slices: Slice[] } {
  const bl = layers.filter(isBracket);
  let chosen: { base: number; amounts: number[]; miss: number } | null = null;
  for (const choice of combos(bl.map(l => l.brackets.length))) {
    // Seçili dilimlerle toplam, tabanın doğrusal fonksiyonudur: total = a*base + c
    const c = forward(0, layers, choice).total;
    const a = forward(1, layers, choice).total - c;
    const base = (retail - c) / a;
    const f = forward(base, layers, choice);
    // Matrahın seçili dilimin [önceki üst sınır, üst sınır] aralığına uzaklığı; 0 = tam uyum.
    const miss = f.matrah.reduce((acc, m, i) => {
      const br = bl[i].brackets, up = br[choice[i]].upTo, lo = choice[i] > 0 ? br[choice[i] - 1].upTo! : -Infinity;
      return acc + Math.max(0, up === null ? 0 : m - up) + Math.max(0, lo - m);
    }, 0);
    if (!chosen || miss < chosen.miss - 1e-9) chosen = { base, amounts: f.amounts, miss };
    if (miss <= 1e-9) break;
  }
  if (!chosen) throw new Error('breakdown: uygun dilim yok');
  return {
    base: chosen.base,
    slices: [
      { key: 'base', label: 'Vergisiz fiyat', amount: chosen.base },
      ...layers.map((l, i) => ({ key: l.key, label: l.label, amount: chosen!.amounts[i] })),
    ],
  };
}
