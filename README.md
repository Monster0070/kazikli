# Fiyat Farkı

Türkiye ile Almanya, ABD, Birleşik Krallık, Yunanistan, Bulgaristan ve Gürcistan arasındaki fiyat farklarını ve nedenlerini gösteren statik site.

## Yerelde çalıştırma

```bash
npm install
npm test          # testler
npm run update    # fiyatları ve kurları çek (data/prices.json, data/rates.json)
npm run dev       # http://localhost:4321
```

## Veriler

| Dosya | Kim günceller | Not |
|---|---|---|
| `data/prices.json`, `data/rates.json` | Gece iş akışı | Elle düzenlemeyin |
| `data/manual-prices.json` | Elle | Her kayıtta `source` (URL) ve `fetchedAt` (verinin tarihi) zorunlu |
| `data/taxes.json` | Elle | Her katmanda resmi `source` ve `validFrom`. Doğrulanamayan vergi girilmez, `notes` içine yazılır |
| `data/wages.json` | Elle | Saatlik **brüt** asgari ücret |
| `data/products.json` | Elle | Ürün tanımları |

Vergi katmanları: `on: "base"` vergisiz fiyata, `"running"` o ana kadarki toplama, `"inclusive"` kendisi dahil KDV-öncesi fiyata uygulanır. `fixed` maktu tutardır, `brackets` ÖTV dilimleridir.

## Yeni ürün ekleme

1. `data/products.json`'a ürünü ekleyin.
2. Otomatik kaynak varsa `scripts/fetchers/` altına `parse` ve `fetcher` yazın, `tests/fixtures/` altına örnek sayfa koyun, `scripts/fetchers/index.ts`'e kaydedin.
3. Yoksa fiyatı `data/manual-prices.json`'a girin.

En az iki ülkede fiyatı olmayan ürünler sitede gösterilmez.

## Yayın

`.github/workflows/update.yml` her gece 03:00 UTC'de fiyatları günceller, değişiklik varsa commit eder ve GitHub Pages'e yayınlar. Depo ayarlarında Pages kaynağı "GitHub Actions" olmalı.

Akaryakıt verisi: [fuel-prices.eu](https://www.fuel-prices.eu) (CC BY 4.0).
