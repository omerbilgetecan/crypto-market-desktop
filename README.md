# Market Desktop

`crypto-market-service` için Electron + React masaüstü istemcisi. Verileri gRPC üzerinden alır.

## Gereksinimler

- Node.js 18+
- Çalışan bir `crypto-market-service` (varsayılan: `localhost:50051`)
- Çalışan bir `mini-market` kimlik servisi (giriş/kayıt, varsayılan: `http://localhost:8085`)

## Kurulum ve çalıştırma

```bash
npm install
npm run dev     # geliştirme (Vite + Electron)
npm start       # build alıp Electron'u başlatır
npm run build   # yalnızca Vite build
```

## Yapılandırma

Servis adresini `MARKET_ADDR` ortam değişkeniyle değiştirebilirsiniz:

```bash
MARKET_ADDR=192.168.1.10:50051 npm run dev
```

Kimlik servisinin adresi `AUTH_ADDR` ile değişir:

```bash
AUTH_ADDR=http://192.168.1.10:8085 npm run dev
```

Al/sat istekleri `crypto-market-service` içindeki HTTP sunucusuna gider (`TRADE_ADDR`, varsayılan `http://localhost:8081`).

Uygulama açılışta giriş/kayıt ekranı gösterir. Servis token dönmediği için oturum yalnızca uygulama açıkken tutulur. Portföy ve bakiyeyi dönen bir endpoint olmadığı için profil ekranı bunları veritabanından salt okuma ile alır (`DB_URL`, varsayılan `postgres://postgres@localhost:5432/crypto_db`). Her al/sat işleminden sonra bakiye de buradan yenilenir.

## Arayüz

Giriş başarılı olunca kısa bir geçiş animasyonu oynar (`src/Intro.jsx`); tıklayarak veya bir tuşa basarak atlanabilir.

Sol menüde Piyasa, Favoriler, Geçmiş ve Ayarlar bulunur. Favoriler (kullanıcı başına) ve tema seçimi bu bilgisayarda saklanır; işlem geçmişi yalnızca açık oturumu kapsar.

## Yapı

- `electron/` — ana süreç ve preload (gRPC istemcisi)
- `src/` — React arayüzü
- `proto/` — gRPC proto tanımları
