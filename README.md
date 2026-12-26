# TubeRadar

## 🇬🇧 English
A Windows desktop app that shows public YouTube channel statistics.

**Features:** search by name, @handle or link; subscribers, views, video count, country, creation date; latest and most viewed videos (from the last 50); side-by-side comparison; CSV export; English/Turkish.

**Not available:** viewer countries, gender or age. YouTube shows these only to the channel owner.

**API key:** in [Google Cloud Console](https://console.cloud.google.com/) create a project, enable **YouTube Data API v3**, create an **API key** and paste it into the app. It is stored encrypted on your PC. Name searches use much more quota than @handle searches.

**Run from source** (Node.js 22.18+):
```bash
npm install
npm start
npm test
npm run dist   # builds dist/TubeRadar-1.0.0.exe on Windows
```
The exe is unsigned, so Windows may show an "unknown publisher" warning.

**Privacy:** no tracking and no own server. The app talks to Google only. Uses YouTube API Services: [YouTube Terms](https://www.youtube.com/t/terms), [Google Privacy Policy](https://policies.google.com/privacy). Not affiliated with YouTube.

## 🇹🇷 Türkçe
YouTube kanallarının herkese açık istatistiklerini gösteren Windows masaüstü uygulaması.

**Özellikler:** ad, @kullanıcı veya linkle arama; abone, izlenme, video sayısı, ülke, açılış tarihi; son ve en çok izlenen videolar (son 50 içinden); karşılaştırma; CSV kaydetme; İngilizce/Türkçe.

**Olmayanlar:** izleyici ülkesi, cinsiyet ve yaş. YouTube bunları yalnızca kanal sahibine gösterir.

**API anahtarı:** [Google Cloud Console](https://console.cloud.google.com/) üzerinde proje aç, **YouTube Data API v3** seçeneğini etkinleştir, **API anahtarı** oluştur ve uygulamaya yapıştır. Bilgisayarında şifreli saklanır.

**Çalıştırma:** `npm install`, sonra `npm start`. Exe için `npm run dist`.

**Gizlilik:** takip yok, ayrı sunucu yok; uygulama yalnızca Google ile konuşur. YouTube ile bağlantılı değildir.

## Author / Geliştirici
- GitHub: [@cankulyas](https://github.com/cankulyas)
- Discord: @cankulyas
