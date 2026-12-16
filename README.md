# kazıklı.io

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

Site GitHub Pages'te `gh-pages` dalından yayınlanır: https://monster0070.github.io/kazikli/

- Elle yayın: `scripts/deploy.sh` (önce fiyatları çekmek için `scripts/deploy.sh --update`).
- Gece otomatik güncelleme: `ci/update.yml` hazır, ancak `gh` oturumunda `workflow` izni olmadığı için henüz etkin değil. Etkinleştirmek için:
  1. `gh auth refresh -s workflow`
  2. `git mv ci/update.yml .github/workflows/update.yml && git commit -m "ci: gece güncellemesi" && git push`
  3. `gh api -X PUT repos/Monster0070/kazikli/pages -f build_type=workflow`

## Alan adı (kazıklı.io)

`kazıklı.io` Türkçe karakter içerdiği için DNS'te Punycode biçimiyle kullanılır: `xn--kazkl-p4ac.io` (alan adını satın alırken bu biçimi kontrol edin). Alan adı alındıktan sonra:

1. DNS'te `CNAME` kaydı: `www` → `monster0070.github.io`; kök alan için GitHub Pages A kayıtları (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153).
2. `public/CNAME` dosyasına alan adını yazın, `astro.config.mjs` içinde `site` alanını yeni adrese, `BASE`'i `/` yapın (deploy betiğindeki `SITE`/`BASE` değerleri dahil).
3. Depo ayarlarında Pages → Custom domain ve "Enforce HTTPS".

Akaryakıt verisi: [fuel-prices.eu](https://www.fuel-prices.eu) (CC BY 4.0).
