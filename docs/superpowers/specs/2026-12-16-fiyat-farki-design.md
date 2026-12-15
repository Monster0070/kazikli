# Fiyat Farkı — Tasarım

Tarih: 2026-12-16

## Amaç ve neden

Herkese açık, Türkçe bir site. Aynı veya benzer ürünlerin Türkiye'deki fiyatını başka ülkelerle karşılaştırır ve **farkın nedenini** gösterir. Amaç satın alma rehberi olmak değil, "Türkiye'de bu neden bu kadar pahalı (ya da ucuz)?" sorusunu rakamla açıklamaktır.

Fark iki şekilde açıklanır:

1. **Vergi kaynaklı ürünler** (telefon, otomobil, akaryakıt, sigara, alkol, konsol): Fiyat katmanlara ayrılır: vergisiz taban fiyat, gümrük, TRT bandrolü, ÖTV, KDV, kur ve satıcı payı. Her ülke için aynı döküm verilir.
2. **Kur ve gelir kaynaklı ürünler** (Big Mac, Netflix, Spotify, ekmek, kira): Fiyatın yanında "kaç saatlik asgari ücrete denk geliyor" karşılaştırması gösterilir.

## Hedefler

- Her fiyatın yanında kaynağı ve "son güncelleme" tarihi görünür.
- Otomatik çekilebilen fiyatlar her gece güncellenir.
- Ücretsiz barındırılır ve sunucu gerekmez.
- Mobilde rahat okunur.

## Hedef olmayanlar

- Satın alma tavsiyesi, "yurt dışından getir" hesaplayıcısı, mağaza linkleri ve affiliate.
- Kullanıcı hesabı, yorum ve yönetim paneli.
- Başlangıçta İngilizce sürüm.

## Kaçınılacaklar (çalışsa bile başarısızlık sayılır)

- Kaynağı ve tarihi olmayan rakam göstermek.
- Çekme işlemi bozulduğunda hata vermeden yanlış ya da boş fiyat göstermek. Bunun yerine son geçerli fiyat tarihiyle birlikte kalır.
- Vergi oranlarını kaynaksız ya da tahmini yazmak.

## Yaklaşımlar

| | Yaklaşım | Artı | Eksi |
|---|---|---|---|
| **Seçilen** | Statik site ve gece çalışan otomatik güncelleme görevi | Ücretsiz, hızlı, bakımı az | Fiyatlar en fazla 1 gün eski. Kaynak site değişirse o ürün donar. |
| | Her ziyarette canlı çekme | Anlık veri | Yavaş, engellenir, sunucu masrafı var |
| | Ücretli veri API'si (Numbeo vb.) | Hazır veri | Aylık ücret, Türkiye vergi dökümü yok |

Kullanıcı 1. yaklaşımı seçti.

## Kararlaştırılanlar

- Site herkese açık olacak.
- Yönetim paneli olmayacak.
- Küçük başlanacak.
- Veriler otomatik güncel tutulacak, elle değişen kısımları (vergi oranları, asgari ücret) Claude güncelleyecek.
- Her iki ürün türü de yer alacak.

## Veri

- **Otomatik (her gece):** döviz kurları, marka resmi ülke sitelerindeki fiyatlar (Apple, Samsung, Sony), akaryakıt fiyatları, Big Mac endeksi (The Economist'in açık verisi; altı ayda bir yayınlanır, ama her gece kontrol edilir) ve abonelik fiyatları (Netflix, Spotify, YouTube Premium).
- **Elle tutulan dosya:** ülke bazında vergi kuralları (ÖTV dilimleri, KDV, gümrük, TRT bandrolü vb.) ve net asgari ücret. Her satırda resmi kaynak linki (Resmi Gazete, GİB, ülkenin vergi idaresi) ve geçerlilik tarihi bulunur.
- **Çekme başarısız olursa:** önceki değer korunur. Değer 14 günden eskiyse ürünün yanında "güncellenemedi" uyarısı görünür.

## Kapsam (ilk sürüm), Claude'un kararı

- **Ülkeler:** Türkiye, Almanya, ABD, Birleşik Krallık, Yunanistan, Bulgaristan, Gürcistan.
- **Ürünler (~12):** iPhone (güncel temel model), Samsung Galaxy S (güncel), PlayStation 5, benzin (1 L), Big Mac, Netflix Standart, Spotify Bireysel, YouTube Premium, bir orta sınıf otomobil (vergi dökümü örneği), bir paket sigara, ekmek, kira (şehir merkezi 1+1, kaynaklı tahmini değer).

## Sayfalar

- **Ana sayfa:** Ürün kartları. Her kartta Türkiye fiyatı, en ucuz ülke ve yüzde fark görünür.
- **Ürün sayfası:** Ülkeler yan yana, TL ve yerel para biriminde. Vergi ürünlerinde katmanlı çubuk grafik (taban, gümrük, ÖTV, KDV...), diğerlerinde "kaç saat çalışmak gerekir" grafiği. Altında kısa bir "Neden?" açıklaması ve kaynaklar.
- **Yöntem sayfası:** Verilerin nereden geldiği, ne sıklıkla güncellendiği ve sınırlamalar.

## Teknik (Claude'un kararı)

- Astro ile statik site ve Node betikleri.
- Gece güncellemesi için GitHub Actions zamanlanmış görevi: betikler veriyi çeker, JSON'a yazar, commit eder, site yeniden derlenir.
- GitHub Pages veya Cloudflare Pages ile ücretsiz barındırma.
- Kur için ücretsiz bir API (TRY ve GEL'i desteklemeli).

## Uygulayıcıya kalanlar

- Her ürün için hangi sayfanın, hangi seçiciyle çekileceği.
- Grafik kütüphanesi seçimi.
- Görsel tasarım ayrıntıları.
- Vergi oranlarının güncel değerleri, uygulama sırasında resmi kaynaklardan doğrulanarak girilir.
