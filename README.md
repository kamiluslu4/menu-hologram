# Menü Hologram (1. aşama prototipi)

Restoran menüsünde bilmediğin bir yemeğin ne olduğunu, telefonda dönen bir "hologram" görüntüsüyle gösterir. Ücretli hiçbir servis kullanmaz, API anahtarı gerekmez.

## Nasıl çalışır

| Adım | Nasıl | Ücret |
|---|---|---|
| Menüden yemek adını okuma | Telefonun kendi yazı tanıması (Google ML Kit) | Ücretsiz |
| Yemeği bulma ve açıklama | Wikipedia (önce Türkçe makale, yoksa İngilizce) | Ücretsiz |
| Fotoğraf | Yalnızca Wikimedia Commons'taki serbest lisanslı görseller, fotoğrafçı ve lisans adı gösterilir | Ücretsiz |
| Hologram efekti | Tamamen telefonda: süzülme, dönme, telefon eğildikçe derinlik (jiroskop), tarama çizgileri, parıltı, titreme | Ücretsiz |

## Klasörler

- `App.tsx`: ekranlar arası geçiş
- `src/screens/`: ana sayfa, menü tarama sonucu, yemek sayfası
- `src/components/Hologram.tsx`: hologram efekti
- `src/services/wiki.ts`: Wikipedia / Commons araması
- `src/services/ocr.ts`: menü fotoğrafından yemek adlarını çıkarma

## Web sürümü (iPhone'da bilgisayarsız)

`main` dalına her yüklemede GitHub Actions web sürümünü derleyip GitHub Pages'e koyar:
https://kamiluslu4.github.io/menu-hologram/

Safari'de açıp "Paylaş → Ana Ekrana Ekle" ile uygulama gibi kullanılabilir. Web sürümünde menüden otomatik yazı okuma yok; iPhone'un Canlı Metin özelliğiyle yemek adını kopyalayıp yapıştırabilirsin.

## Telefonda denemek

Bilgisayarda Node.js kurulu olmalı.

```bash
npm install
npx expo start
```

### Hızlı deneme (Expo Go)
Telefona **Expo Go** uygulamasını kur, terminaldeki QR kodu okut. Yemek adını yazarak arama ve hologram çalışır. **Menüden yazı okuma Expo Go'da çalışmaz** (yerel modül gerektirir), uygulama bunu ekranda söyler.

### Tam sürüm (yazı okuma dahil): development build
```bash
npx expo run:android      # Android Studio kuruluysa
npx expo run:ios          # Mac + Xcode gerekir
# ya da bilgisayara bir şey kurmadan, bulutta (ücretsiz kota var):
npx eas-cli@latest build --profile development --platform android
```

## Bilinen sınırlar

- Görüntü tek bir fotoğraftan yapılır. Yemek sağa sola döner ve derinlik hissi verir ama gerçek 360° 3D değildir (o 2. aşama).
- Wikipedia'da olmayan ya da çok yerel yemeklerde sonuç çıkmayabilir.
- Türkçe makalesi olmayan yemeklerde açıklama İngilizcedir.
- Geçmiş ("Son baktıkların") şimdilik uygulama kapanınca silinir.
- `app.json` içindeki `com.example.menuhologram` kimliği mağazaya yüklemeden önce değiştirilmeli.
