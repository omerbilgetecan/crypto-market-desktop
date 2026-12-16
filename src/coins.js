// Serviste coin listesini döndüren bir RPC yok (proto'da yalnızca GetCoinPrice ve StreamCoinPrice var).
// Bu liste server.go içindeki başlangıç verisiyle aynı olmalı.
export const COINS = [
  'BTC', 'Binance Coin', 'Solana', 'Ripple', 'Cardano', 'Avalanche', 'Polkadot',
  'Chainlink', 'Polygon', 'Near Protocol', 'Render Token', 'Fetch.ai', 'Fantom', 'Sui',
  'Aptos', 'Shiba Inu', 'Litecoin', 'Cosmos', 'Injective', 'Immutable X', 'The Sandbox',
];

// Fiyatı SOAP adapter üzerinden gerçek piyasadan gelen coin.
export const EXTERNAL_COIN = 'Polkadot';
// Bu kadar saniye değişmeyen dış fiyat, SOAP adapter'ın yanıt vermediği anlamına gelir.
export const EXTERNAL_STALE_S = 15;
