# Kesik

2-4 kişilik bir kesme oyunu. Her turda tahtaya yeni bir nesne (karpuz, simit, havuç, pizza, balık…) ve bir yüzde gelir. Oyuncular bıçağı kaydırıp nesneyi istenen **alan** oranında keser; hedefe en yakın kesim en çok puanı alır. Lobide tur sayısı, kesim süresi ve isteğe bağlı uzunluk cetveli seçilir.

## Oyun modları

- **Aynı cihazda:** Cihaz elden ele dolaşır, herkes sırayla keser. Sunucu gerekmez.
- **Çevrimiçi:** Bir oyuncu oda kurar, 4 harfli kodu paylaşır. Diğerleri kendi cihazlarından koda katılır ve herkes aynı anda keser. Bu mod `server.js` içindeki WebSocket oda servisini kullanır.

## Yerelde çalıştırma

```bash
npm install
npm start
# http://localhost:3000
```

## Yayına alma

Sunucu tek bir Node.js süreci: `public/` klasörünü sunar ve `/ws` adresinde odaları yönetir. WebSocket destekleyen her Node barındırma hizmetinde çalışır.

**Render (ücretsiz plan):** Render'da *New → Blueprint* seçip bu depoyu bağla. `render.yaml` gerisini halleder. Ücretsiz planda sunucu bir süre boşta kalınca uyur; ilk açılış birkaç saniye sürebilir.

Diğer seçenekler (Railway, Fly.io, kendi sunucun): `npm install` ve `npm start` yeterli, port `PORT` ortam değişkeninden okunur.

Sadece `public/index.html` dosyasını statik bir sunucuya (ör. GitHub Pages) koyarsan oyun aynı cihaz modunda çalışır; çevrimiçi mod sunucu olmadan açılmaz.

## Yapı

- `public/index.html`: oyunun tamamı (çizimler, kesme, puanlama, lobi, çevrimiçi istemci)
- `server.js`: statik dosya sunucusu ve oda servisi
- `render.yaml`: Render için dağıtım tanımı
