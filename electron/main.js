const { app, BrowserWindow, ipcMain, nativeTheme } = require('electron');
const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');

const ADDR = process.env.MARKET_ADDR || 'localhost:50051';
const PROTO = path.join(__dirname, '..', '..', 'proto', 'crypto-game', 'v1', 'crypto-game.proto');
const DEV = process.argv.includes('--dev');
const STALE_AFTER_MS = 4000; // bu süre veri gelmezse bağlantı "kesik" sayılır
const RETRY_MS = 2000;

const definition = protoLoader.loadSync(PROTO, { keepCase: true, longs: String, defaults: true });
const { CoinService } = grpc.loadPackageDefinition(definition);
const client = new CoinService(ADDR, grpc.credentials.createInsecure());

let win = null;
const streams = new Map(); // coin adı -> aktif çağrı
const wanted = new Set();
let lastData = 0;
let lastError = '';
let status = { state: 'connecting', detail: '' };

function send(channel, payload) {
  if (win && !win.isDestroyed()) win.webContents.send(channel, payload);
}

function setStatus(next) {
  if (next.state === status.state && next.detail === status.detail) return;
  status = next;
  send('market:status', { ...status, t: Date.now() });
}

function open(name) {
  if (!wanted.has(name) || streams.has(name)) return;
  const call = client.StreamCoinPrice({ name });
  streams.set(name, call);

  call.on('data', (msg) => {
    lastData = Date.now();
    send('market:price', { name, price: msg.price, t: lastData });
  });
  call.on('error', (err) => {
    streams.delete(name);
    if (err.code === grpc.status.CANCELLED) return;
    lastError = `${name}: ${err.details || err.message}`;
    // UNKNOWN: sunucu bu coin için hata döndürdü (ör. geçersiz ad), yeniden denemenin anlamı yok.
    if (err.code !== grpc.status.UNKNOWN) setTimeout(() => open(name), RETRY_MS);
  });
  call.on('end', () => {
    streams.delete(name);
    setTimeout(() => open(name), RETRY_MS);
  });
}

ipcMain.handle('market:subscribe', (_e, names) => {
  names.forEach((n) => { wanted.add(n); open(n); });
  return { address: ADDR };
});
ipcMain.handle('market:status', () => ({ ...status, t: Date.now() }));

setInterval(() => {
  const fresh = Date.now() - lastData < STALE_AFTER_MS;
  if (fresh) setStatus({ state: 'up', detail: '' });
  else if (lastError) setStatus({ state: 'down', detail: lastError });
}, 1000);

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 760,
    minHeight: 560,
    autoHideMenuBar: true,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#0C1114' : '#EBEEF0',
    title: 'Piyasa Ekranı',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  if (DEV) win.loadURL('http://localhost:5173');
  else win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  win.on('closed', () => { win = null; });
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
  streams.forEach((call) => call.cancel());
  client.close();
  app.quit();
});
