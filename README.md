# Kayıp Protokol

**Kayıp Protokol**, Three.js ile geliştirilen, birinci şahıs kameralı 3D hikâye tabanlı matematik kaçış oyunudur. Oyuncu, tek bir araştırma tesisinin birbirine bağlı on bölümünü keşfeder; matematiksel doğrulamaları fiziksel mekanizmalarla çözer ve tesisin geçmişine ait kayıtları toplar.

## Yayınlama

GitHub Pages üzerinden yayınlamak için **Settings → Pages → Deploy from a branch → main → /(root)** seçeneğini kullan.

## Kontroller

- **W / A / S / D:** Hareket
- **Fare:** Birinci şahıs bakış kontrolü (Pointer Lock)
- **E:** Nişan alınan yakındaki nesneyle etkileşim
- **Tablet:** Dokunmatik mod, sürükleyerek bakış ve ekrandaki yön tuşları
- **Dokunmatik yön tuşları:** Tablet hareket kontrolü
- **ESC:** Duraklatma menüsü

## Oyun sistemleri

- Birbirinden farklı mimari ve çevre düzenine sahip 10 araştırma bölümü
- Birinci şahıs perspektif kamera, fareyle serbest bakış ve çarpışma kontrollü hareket
- Laboratuvar, arşiv, enerji, geometri, siber güvenlik, deney, optik, mekanik, veri merkezi ve final odası
- Her bölüme özel matematik soruları ve fiziksel mekanizma arayüzleri
- Kademeli ipuçları, araştırma belgeleri, envanter, tesis haritası ve görev günlüğü
- Yerel otomatik kayıt ve kaldığın yerden devam etme
- Kayar güvenlik kapıları, dönen mekanik parçalar, lazer ışınları ve oda bazlı ambiyans sesleri
- Mevcut FBX varlıklarının seçili odalarda kullanımı; model yüklenemezse prosedürel çevre korunur

## Proje yapısı

- `game.js`: Oyun akışı, hareket, etkileşim, kayıt ve arayüz
- `room-scenes.js`: On ayrı 3D oda sahnesi ve çevre düzeni
- `puzzle-data.js`: Matematik soruları ve hikâye kayıtları
- `audio-system.js`: Oda ambiyansı ve etkileşim sesleri
- `model-decor.js`: FBX / glTF / GLB model yükleyicisi
- `surface-finish.js`: Prosedürel yüzey dokuları

## Teknoloji

HTML, CSS, JavaScript ve Three.js. Three.js kütüphanesi CDN üzerinden yüklenir. Sunucu veya ücretli API gerekmez.
