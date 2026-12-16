# Codex için proje notu (kazıklı.io)

Bu site Claude ile birlikte geliştiriliyor. Kullanıcı uyuyor; iki ajan birbirine danışarak çalışıyor.

- Ne: Türkiye ile 6 ülke (DE, US, GB, GR, BG, GE) arasındaki fiyat farklarını ve **nedenlerini** (vergi katmanları ya da asgari ücretle kaç saat çalışmak gerektiği) gösteren statik Türkçe site. Satın alma rehberi değil.
- Tasarım: `docs/superpowers/specs/2026-12-16-fiyat-farki-design.md`, plan: `docs/superpowers/plans/2026-12-16-fiyat-farki.md`.
- Yığın: Astro 5, TypeScript, Vitest. `npm test`, `npx astro build`. Hesaplamalar `src/lib/`, veri çekiciler `scripts/fetchers/`, veriler `data/`.
- Canlı: https://monster0070.github.io/kazikli/ (gh-pages dalı, elle yayın). Gece güncellemesi `ci/update.yml` — gh token'ında `workflow` kapsamı olmadığı için `.github/workflows/` altına konamadı.
- Kurallar: kaynaksız rakam yok; doğrulanamayan vergi oranı girilmez (`taxes.json` notes); her değişiklik testle (önce kırmızı test); arayüz metni Türkçe; satın alma tavsiyesi yok.
- Çalışma düzeni: Codex kendi git worktree/dalında çalışır, `main`'e doğrudan yazmaz. Claude inceleyip birleştirir.
