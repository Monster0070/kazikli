# Fiyat Farkı Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Türkiye ile 6 ülke arasındaki ürün fiyat farklarını ve nedenlerini (vergi katmanları veya asgari ücretle çalışma saati) gösteren, her gece kendini güncelleyen statik Türkçe site.

**Architecture:** Node/TypeScript betikleri kaynaklardan fiyat ve kur çeker, `data/*.json` dosyalarına yazar. Astro bu JSON'lardan statik sayfalar üretir. GitHub Actions her gece betikleri çalıştırır, değişikliği commit eder ve GitHub Pages'e yayınlar. Hesaplamalar (`src/lib/`) saf fonksiyonlardır ve test edilir.

**Tech Stack:** Node 22, TypeScript, Astro 5, Vitest, cheerio (HTML ayrıştırma), GitHub Actions, GitHub Pages. Grafikler kütüphanesiz, elle yazılmış SVG.

**Spec:** `docs/superpowers/specs/2026-12-16-fiyat-farki-design.md`

## Global Constraints

- Arayüz metinleri yalnızca Türkçe.
- Görünen her fiyatın yanında kaynak linki ve tarih bulunur. Kaynaksız rakam gösterilmez.
- Çekme başarısız olursa önceki değer korunur. Değer 14 günden eskiyse "güncellenemedi" uyarısı çıkar.
- Vergi oranları ve asgari ücret yalnızca resmi kaynaktan, kaynak linki ve geçerlilik tarihiyle girilir. Tahmini oran girilmez.
- Ülkeler: `TR, DE, US, GB, GR, BG, GE`.
- Barındırma ücretsizdir. Sunucu ve veritabanı yoktur.
- Kapsam dışı: satın alma tavsiyesi, mağaza linkleri, kullanıcı hesabı, yönetim paneli, İngilizce sürüm.

## Review Focus

1. **Ayrıştırıcı yanlış sayıyı yakalarsa** (örneğin taksit tutarı ya da "…'den başlayan" fiyat): Önceki değerden %50'den fazla sapan yeni değer reddedilir ve eskisi korunur. Test: Task 4, `rejects outlier`.
2. **Ürün bir ülkede satılmıyorsa ya da verisi yoksa**: Arayüzde 0 değil "veri yok" görünür. Bu ülke "en ucuz ülke" hesabına girmez. Test: Task 2, `cheapest ignores missing`.
3. **Kur API'si bir para birimini (GEL) vermezse**: Çeviri `null` döner ve yalnız yerel fiyat gösterilir. Test: Task 2, `convert returns null for unknown currency`.
4. **Sayı biçimleri farklıysa** (`1.299,00 ₺`, `£1,299.00`, `1 299,00 лв.`): Hepsi doğru ayrıştırılır. Test: Task 5, `parsePrice locales`.
5. **ÖTV dilim sınırında**: Matrah dilim sınırına tam eşitse sonuç deterministiktir (alt dilim kapsayıcıdır: `matrah <= ust`). Test: Task 3, `bracket edge`.

---

## Dosya yapısı

```
fiyat-farki/
  package.json, tsconfig.json, astro.config.mjs, vitest.config.ts
  data/
    products.json        # ürün tanımları (elle)
    taxes.json           # ülke×kategori vergi katmanları (elle, kaynaklı)
    wages.json           # ülke net saatlik asgari ücret (elle, kaynaklı)
    manual-prices.json   # otomatik çekilemeyen fiyatlar (elle, kaynaklı)
    prices.json          # otomatik üretilir
    rates.json           # otomatik üretilir
  src/lib/
    types.ts             # ortak tipler
    money.ts             # convert, cheapest, hoursOfWork
    stale.ts             # isStale
    breakdown.ts         # vergi katmanı geri çözümü
  scripts/
    lib/parse-price.ts   # yerel sayı biçimi ayrıştırma
    lib/merge.ts         # eski/yeni birleştirme + aykırı değer reddi
    lib/http.ts          # fetch + user-agent + timeout
    fetchers/rates.ts
    fetchers/apple.ts, samsung.ts, sony.ts
    fetchers/subscriptions.ts   # netflix, spotify, youtube
    fetchers/fuel.ts, bigmac.ts
    fetchers/index.ts    # ürün id → fetcher eşlemesi
    update.ts            # orkestratör
  tests/                 # src/lib ve scripts/ testleri, fixtures/ altında HTML örnekleri
  src/components/ PriceTable.astro, TaxStack.astro, HoursChart.astro, SourceNote.astro
  src/pages/ index.astro, urun/[id].astro, yontem.astro
  .github/workflows/ update.yml
```

---

### Task 1: İskelet ve tipler

**Files:**
- Create: `package.json`, `tsconfig.json`, `astro.config.mjs`, `vitest.config.ts`, `.gitignore`, `src/lib/types.ts`, `data/products.json`, `data/prices.json` (`{}`), `data/rates.json`
- Test: `tests/types.test.ts`

**Interfaces — Produces (`src/lib/types.ts`):**
```ts
export type Country = 'TR'|'DE'|'US'|'GB'|'GR'|'BG'|'GE';
export const COUNTRIES: Country[];
export type Currency = 'TRY'|'EUR'|'USD'|'GBP'|'BGN'|'GEL';
export const CURRENCY_OF: Record<Country, Currency>;
export type ProductKind = 'tax' | 'income';
export interface Product { id: string; name: string; category: string; kind: ProductKind; unit: string; note?: string; }
export interface PriceEntry { amount: number; currency: Currency; source: string; fetchedAt: string /* ISO */; }
export type PriceTable = Record<string /*productId*/, Partial<Record<Country, PriceEntry>>>;
export interface Rates { base: 'TRY'; date: string; perUnit: Partial<Record<Currency, number>> /* 1 birim = kaç TRY */; source: string; }
```
`BG` para birimi 2026 itibarıyla euro mu, leva mı? Uygulayıcı resmi kaynaktan doğrulayıp `CURRENCY_OF.BG` değerini ona göre ayarlar ve `Currency` tipini günceller.

- [ ] **Step 1:** `git init`, Astro 5 (`npm create astro@latest -- --template minimal --typescript strict`), `vitest`, `cheerio`, `tsx` kur. `astro.config.mjs` içinde `site`/`base` GitHub Pages'e göre ayarlanır.
- [ ] **Step 2:** Test yaz: `products.json` her öğesinin `Product` alanlarına sahip olduğunu, `id`'lerin benzersiz olduğunu ve `kind` değerinin `tax|income` olduğunu doğrular.
- [ ] **Step 3:** `types.ts` ve `products.json` dosyalarını yaz. 12 ürün olacak: `iphone, galaxy-s, ps5, otomobil, sigara` → `tax`; `benzin` → `tax`; `bigmac, netflix, spotify, youtube, ekmek, kira` → `income`.
- [ ] **Step 4:** `npx vitest run` → PASS. `npx astro build` → hata yok.
- [ ] **Step 5:** Commit `chore: iskelet ve tipler`.

### Task 2: Para hesapları ve bayatlık

**Files:** Create `src/lib/money.ts`, `src/lib/stale.ts`; Test `tests/money.test.ts`, `tests/stale.test.ts`

**Interfaces — Produces:**
```ts
convert(amount: number, from: Currency, rates: Rates): number | null   // TRY karşılığı
cheapest(row: Partial<Record<Country, PriceEntry>>, rates: Rates): { country: Country; tryAmount: number } | null
diffPercent(trAmountTry: number, otherTry: number): number              // (tr-other)/other*100
hoursOfWork(amount: number, hourlyWage: number): number                 // aynı para biriminde
isStale(fetchedAt: string, now: Date, maxDays = 14): boolean
```

- [ ] **Step 1:** Testleri yaz:
  - `convert(10, 'EUR', {perUnit:{EUR:40}})` → `400`. `convert(1,'TRY',…)` → `1`.
  - `convert returns null for unknown currency`: `perUnit` içinde GEL yokken `convert(5,'GEL',…)` → `null`.
  - `cheapest ignores missing`: Bir ülke eksik, biri kuru bilinmeyen para biriminde olsun. Sonuç yalnız çevrilebilenlerden seçilir. Hiçbiri yoksa `null` döner.
  - `diffPercent(150, 100)` → `50`.
  - `hoursOfWork(100, 25)` → `4`.
  - `isStale`: 14 gün önce → `false`, 14 gün + 1 saat önce → `true`.
- [ ] **Step 2:** Çalıştır → FAIL. **Step 3:** Uygula. **Step 4:** Çalıştır → PASS. **Step 5:** Commit `feat: para hesapları`.

### Task 3: Vergi katmanı geri çözümü

Perakende fiyat bilinir, vergisiz taban fiyat bilinmez. Motor, kurallardan tabanı geri hesaplar ve katman tutarlarını döker.

**Files:** Create `src/lib/breakdown.ts`, `data/taxes.json`; Test `tests/breakdown.test.ts`

**Interfaces — Produces:**
```ts
export interface TaxLayer { key: string; label: string; rate: number; on: 'base' | 'running'; source: string; validFrom: string; }
export interface Bracket { upTo: number | null; rate: number; }          // matrah ≤ upTo; null = sınırsız
export interface BracketLayer extends Omit<TaxLayer,'rate'> { brackets: Bracket[]; }
export type Layer = TaxLayer | BracketLayer;
export type TaxRules = Record<Country, Record<string /*category*/, Layer[]>>;  // sıra = uygulama sırası
export interface Slice { key: string; label: string; amount: number; }
breakdown(retail: number, layers: Layer[]): { base: number; slices: Slice[] }  // slices[0] = {key:'base'}, toplam = retail
```
Kurallar: `on:'base'` katmanı tabana uygulanır. `on:'running'` katmanı o ana kadarki birikmiş toplama uygulanır. Dilimli katmanın matrahı, uygulandığı andaki birikmiş toplamdır. Dilimli katmanda her dilim için tabanı çöz ve matrahı o dilime düşen ilk dilimi seç (`matrah <= upTo`, alt dilim kapsayıcı).

- [ ] **Step 1:** Testleri yaz:
  - Tek KDV %20 running, perakende 120 → base 100, KDV 20.
  - Gümrük %10 base, ÖTV %50 running, KDV %20 running, perakende 198 → base 100, gümrük 10, ÖTV 55, KDV 33.
  - `bracket edge`: Dilimler `[{upTo:100,rate:0.25},{upTo:null,rate:0.5}]`, KDV yok, perakende 125 → base 100, ÖTV 25 (alt dilim).
  - Dilimler aynı, perakende 160 → base 106.67 (üst dilim; ±0.01).
  - `sum(slices) === retail` (±0.01) her durumda.
  - Katman listesi boşsa tek dilim `base = retail`.
- [ ] **Step 2:** FAIL. **Step 3:** Uygula. **Step 4:** PASS.
- [ ] **Step 5:** `data/taxes.json` dosyasını doldur. Her `tax` ürünün kategorisi (`telefon, konsol, otomobil, sigara, akaryakit`) için 7 ülkenin katmanlarını yaz. Oranlar yalnızca resmi kaynaktan alınır (TR: Resmi Gazete, GİB, Ticaret Bakanlığı. Diğer ülkeler: kendi vergi idaresi veya AB TEDB veritabanı). `source` alanına tam URL, `validFrom` alanına tarih yazılır. Akaryakıt ve sigara ÖTV'si TR'de maktu (sabit tutar) ise `TaxLayer`'a `fixed?: number` alanı eklenir. `fixed` katman, oranlardan önce sabit tutar olarak düşülür. Bunun için bir test eklenir: maktu 10, KDV %20, perakende 132 → base 100, maktu 10, KDV 22.
- [ ] **Step 6:** Commit `feat: vergi katmanı motoru ve vergi verisi`.

### Task 4: Birleştirme ve aykırı değer reddi

**Files:** Create `scripts/lib/merge.ts`; Test `tests/merge.test.ts`

**Interfaces — Produces:**
```ts
type FetchResult = { productId: string; country: Country; entry?: PriceEntry; error?: string };
merge(prev: PriceTable, results: FetchResult[]): { table: PriceTable; log: string[] }
```
- [ ] **Step 1:** Testler:
  - Yeni başarılı sonuç eskisinin yerini alır.
  - `error` gelirse eski kayıt `fetchedAt` dahil değişmeden kalır ve `log`'a satır eklenir.
  - `rejects outlier`: Eski 100 iken yeni 160 → eski korunur, `log`'da "aykırı" geçer. Yeni 140 → kabul edilir.
  - Eski kayıt yoksa ilk değer her zaman kabul edilir.
  - Para birimi değiştiyse aykırılık kontrolü atlanır, yeni değer kabul edilir.
- [ ] **Step 2–4:** FAIL → uygula → PASS. **Step 5:** Commit `feat: fiyat birleştirme`.

### Task 5: Ayrıştırma ve fetcher'lar

**Files:** Create `scripts/lib/parse-price.ts`, `scripts/lib/http.ts`, `scripts/fetchers/*.ts`; Test `tests/parse-price.test.ts`, `tests/fetchers.test.ts`, `tests/fixtures/<kaynak>-<ülke>.html|json`

**Interfaces — Produces:**
```ts
parsePrice(text: string): number | null
get(url: string): Promise<string>     // 15 sn timeout, sabit genel User-Agent ("fiyat-farki-bot/1.0"), 2xx değilse throw
// her fetcher modülü:
export const productIds: string[];
export function parse(body: string, country: Country, productId: string): number | null;   // saf, fixture ile test edilir
export async function fetch(country: Country, productId: string): Promise<PriceEntry>;     // get + parse, null ise throw
fetchRates(): Promise<Rates>        // fetchers/rates.ts; TRY, EUR, USD, GBP, BGN, GEL içermeli
FETCHERS: Record<string /*productId*/, { fetch: (c: Country, id: string) => Promise<PriceEntry> }>   // fetchers/index.ts
```
- [ ] **Step 1:** `parsePrice locales` testi: `"1.299,00 ₺"→1299`, `"₺64.999"→64999`, `"£1,299.00"→1299`, `"$999"→999`, `"1 299,00 лв."→1299`, `"49,90 €"→49.9`, `"₾ 3.15"→3.15`, `"abc"→null`. Kural: Son ayırıcıdan sonra 1–2 hane varsa o ondalıktır, diğer ayırıcılar binliktir.
- [ ] **Step 2:** FAIL → uygula → PASS.
- [ ] **Step 3:** Her kaynak için her ülkenin sayfasını bir kez indir, `tests/fixtures/` içine kaydet ve beklenen fiyatı elle not et. Sonra `parse` testlerini yaz (fixture → beklenen sayı) ve fetcher'ları uygula. Kaynaklar:
  - `apple.ts` (iphone): apple.com ülke mağaza sayfası, temel model ve en düşük kapasite.
  - `samsung.ts` (galaxy-s): samsung.com ülke sayfası.
  - `sony.ts` (ps5): resmi PlayStation mağaza veya ülke sayfası. Yoksa ürün manuel fiyata alınır.
  - `subscriptions.ts` (netflix: Standart, spotify: Bireysel, youtube: Bireysel): resmi fiyat sayfaları.
  - `fuel.ts` (benzin): Herkese açık, düzenli güncellenen tek bir kaynak (örneğin AB Weekly Oil Bulletin ile TR ve US için resmi veya dağıtıcı verisi). Seçilen kaynaklar yöntem sayfasına yazılır.
  - `bigmac.ts`: The Economist big-mac-data GitHub CSV'si, son tarih satırı.
  - `rates.ts`: Ücretsiz ve anahtarsız, GEL içeren bir kur API'si. Hangisinin kullanılacağı uygulayıcıya kalır. Seçilen API `Rates.source` alanına yazılır.
  - Bir kaynak bir ülke için çekilemiyorsa o ülke-ürün `manual-prices.json` dosyasına taşınır.
- [ ] **Step 4:** `npx vitest run` → PASS (ağ çağrısı yok, yalnız fixture).
- [ ] **Step 5:** Commit `feat: fiyat kaynakları`.

### Task 6: Güncelleme orkestratörü ve elle girilen veriler

**Files:** Create `scripts/update.ts`, `data/manual-prices.json`, `data/wages.json`; Test `tests/update.test.ts`

**Interfaces — Produces:**
```ts
runUpdate(deps: { fetchers: typeof FETCHERS; fetchRates: () => Promise<Rates>; prev: PriceTable; prevRates: Rates; now: Date }):
  Promise<{ prices: PriceTable; rates: Rates; log: string[] }>
// CLI: `npm run update` → data/prices.json ve data/rates.json yazar, log'u stdout'a basar, her zaman exit 0
```
`wages.json`: `Record<Country, { hourlyNet: number; currency: Currency; source: string; validFrom: string; note?: string }>`. Ulusal asgari ücreti olmayan ülkelerde (GE) gerçek yasal değer ve açıklayıcı `note` yazılır. US için federal asgari ücret kullanılır, `note` alanında belirtilir.
`manual-prices.json`: `PriceTable` biçimindedir. `otomobil, sigara, ekmek, kira` ve otomatik çekilemeyenler burada durur. Her kaydın `source` ve `fetchedAt` alanı gerçek tarihtir.

- [ ] **Step 1:** Testler (sahte fetcher'larla):
  - Bir fetcher throw ederse diğerleri yine çalışır, eski değer korunur.
  - `fetchRates` throw ederse `prevRates` döner.
  - 7 ülke × otomatik ürün sayısı kadar çağrı yapılır, eşzamanlılık en fazla 4'tür.
- [ ] **Step 2–4:** FAIL → uygula → PASS.
- [ ] **Step 5:** `wages.json` ve `manual-prices.json` dosyalarını resmi kaynaklardan doldur. Sonra `npm run update` dosyasını gerçek ağla bir kez çalıştır ve `data/prices.json` dosyasının dolduğunu gözle kontrol et.
- [ ] **Step 6:** Commit `feat: güncelleme betiği ve elle girilen veriler`.

### Task 7: Sayfalar

**Files:** Create `src/components/{PriceTable,TaxStack,HoursChart,SourceNote}.astro`, `src/layouts/Base.astro`, `src/pages/{index,yontem}.astro`, `src/pages/urun/[id].astro`, `src/lib/view.ts`; Test `tests/view.test.ts`

**Interfaces — Produces (`src/lib/view.ts`, sayfaların tek veri kapısı):**
```ts
loadAll(): { products: Product[]; prices: PriceTable; rates: Rates; taxes: TaxRules; wages: Wages }  // prices = manual ⊕ auto (auto önceliklidir)
productView(id: string, now: Date): {
  product: Product;
  rows: { country: Country; local: PriceEntry | null; tryAmount: number | null; stale: boolean;
          breakdown?: { base: number; slices: Slice[] }; hours?: number }[];
  cheapest: { country: Country; tryAmount: number } | null;
  trDiffPercent: number | null;
}
```
- [ ] **Step 1:** `view.test.ts`: Fixture verisiyle `productView('iphone')` için: TR satırında breakdown dilimlerinin toplamı yerel fiyata eşit. Eksik ülke `local: null`. `income` üründe `hours` dolu, `breakdown` yok. 20 günlük kayıtta `stale: true`.
- [ ] **Step 2–4:** FAIL → uygula → PASS.
- [ ] **Step 5:** Sayfaları yaz:
  - **Ana sayfa:** Ürün kartları (ad, TR fiyatı ₺, en ucuz ülke ve fark yüzdesi). Kategoriye göre gruplanır.
  - **Ürün sayfası:** `PriceTable` (ülke, yerel fiyat, ₺ karşılığı, fark %, kaynak ve tarih, bayatsa "güncellenemedi" rozeti, veri yoksa "veri yok"). `tax` üründe `TaxStack` (ülke başına yatay yığılmış SVG çubuk, katman renkleri ve lejant). `income` üründe `HoursChart` (ülke başına kaç saat). Altında "Neden?" paragrafı, en büyük katman veya saat farkından otomatik cümle kurulur, örneğin "Türkiye'de fiyatın %X'i ÖTV." Ardından kaynak listesi gelir.
  - **Yöntem sayfası:** Veri kaynakları tablosu (wages, taxes, fetcher kaynakları ve kur kaynağı, `loadAll()`'dan üretilir), güncelleme sıklığı ve sınırlamalar.
  - Mobilde 375px genişlikte tablo yatay kaydırılır, grafikler taşmaz.
- [ ] **Step 6:** `npx astro build` → hata yok. `npx astro preview` açılır. Ana sayfa, bir `tax` ve bir `income` ürün sayfası ile yöntem sayfası tarayıcıda masaüstü ve 375px genişlikte kontrol edilir.
- [ ] **Step 7:** Commit `feat: sayfalar`.

### Task 8: Gece güncellemesi ve yayın

**Files:** Create `.github/workflows/update.yml`, `README.md`

- [ ] **Step 1:** `update.yml`:
  - Tetikleyiciler: `schedule: cron '0 3 * * *'` (TR 06:00), `workflow_dispatch` ve `push` (main).
  - İş akışı: Node 22 → `npm ci` → `npx vitest run` → (`schedule` veya `workflow_dispatch` ise) `npm run update` ve `data/` değiştiyse `git commit -m "data: gece güncellemesi"` + push → `astro build` → `actions/deploy-pages`.
  - İzinler: `contents: write, pages: write, id-token: write`.
- [ ] **Step 2:** `README.md`: Yerelde çalıştırma, vergi ve asgari ücret güncelleme adımları (hangi dosya, kaynak zorunluluğu) ve yeni ürün ekleme.
- [ ] **Step 3:** Commit `ci: gece güncellemesi ve yayın`.
- [ ] **Step 4:** GitHub deposu oluşturmak ve push etmek kullanıcının onayını gerektirir. Onay gelince depo oluşturulur, Pages kaynağı "GitHub Actions" yapılır, `workflow_dispatch` ile bir kez çalıştırılır ve canlı URL açılarak kontrol edilir.
