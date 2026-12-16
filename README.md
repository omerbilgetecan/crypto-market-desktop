# Market Desktop

`crypto-market-service` için Electron + React masaüstü istemcisi. Verileri gRPC üzerinden alır.

## Gereksinimler

- Node.js 18+
- Çalışan bir `crypto-market-service` (varsayılan: `localhost:50051`)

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

## Yapı

- `electron/` — ana süreç ve preload (gRPC istemcisi)
- `src/` — React arayüzü
- `proto/` — gRPC proto tanımları
