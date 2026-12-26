const { app, BrowserWindow, ipcMain, nativeTheme } = require('electron');
const path = require('path');
const grpc = require('@grpc/grpc-js');
const protoLoader = require('@grpc/proto-loader');
const { Pool } = require('pg');

const ADDR = process.env.MARKET_ADDR || 'localhost:50051';
const AUTH_ADDR = (process.env.AUTH_ADDR || 'http://localhost:8085').replace(/\/+$/, '');
const AUTH_TIMEOUT_MS = 8000;
// crypto-market-service içindeki Fiber sunucusu (/buy, /sell)
const TRADE_ADDR = (process.env.TRADE_ADDR || 'http://localhost:8081').replace(/\/+$/, '');
// Portföy ve bakiyeyi okuyan endpoint olmadığı için veritabanından yalnızca okuma yapılır.
// Varsayılan, crypto-market-service'in kullandığı bağlantıyla aynı.
const DB_URL = process.env.DB_URL || 'postgres://postgres@localhost:5432/crypto_db';
const PROTO = path.join(__dirname, '..', 'proto', 'crypto-game', 'v1', 'crypto-game.proto');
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
// Kimlik servisi (mini-market, HTTP). İstekler ana süreçten gider: renderer sandbox'ta kalır, CORS sorunu olmaz.
// mini-market token dönmüyor; giriş yapan kullanıcının id'si yalnızca ana süreçte tutulur ve
// al/sat ile portföy istekleri bu id ile yapılır (renderer başka bir id gönderemez).
let session = null; // { userid, username }

let pool = null;
function db() {
  pool ??= new Pool({ connectionString: DB_URL, max: 2, connectionTimeoutMillis: 4000 });
  return pool;
}

async function readBalance(userid) {
  const { rows } = await db().query('SELECT balance FROM balance WHERE userid = $1', [userid]);
  return rows.length ? Number(rows[0].balance) : null;
}

async function postJSON(url, body) {
  let res;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    });
  } catch (err) {
    const timeout = err?.name === 'TimeoutError';
    return { netError: timeout ? 'Sunucu yanıt vermedi.' : `Sunucuya ulaşılamadı (${new URL(url).origin}).` };
  }
  let data = null;
  try { data = await res.json(); } catch { /* gövde JSON değil */ }
  return { res, data };
}

async function authRequest(route, body) {
  const username = String(body?.username ?? '').trim();
  const password = String(body?.password ?? '');
  if (!username || !password) return { ok: false, error: 'Kullanıcı adı ve şifre zorunlu.' };
  const { res, data, netError } = await postJSON(`${AUTH_ADDR}${route}`, { username, password });
  if (netError) return { ok: false, error: netError };
  if (!res.ok) return { ok: false, error: data?.error || `Sunucu hatası (${res.status}).` };
  if (typeof data?.userid !== 'number') return { ok: false, error: 'Sunucudan beklenmeyen yanıt.' };
  session = { userid: data.userid, username };
  return { ok: true, userid: data.userid, username, balance: Number(data.balance) || 0 };
}

ipcMain.handle('auth:login', (_e, body) => authRequest('/login', body));
ipcMain.handle('auth:register', (_e, body) => authRequest('/register', body));
ipcMain.handle('auth:address', () => AUTH_ADDR);
ipcMain.handle('auth:logout', () => { session = null; });

// Servis hataları HTTP 200 ile { code, err } olarak döner; err bazen metin, bazen Postgres hata nesnesi.
function tradeError(err) {
  const msg = typeof err === 'string' ? err : err?.Message || err?.message || JSON.stringify(err ?? '');
  if (/balance_balance_check/.test(msg)) return 'Yetersiz bakiye.';
  if (/assets_amount_check/.test(msg)) return 'Elindeki miktardan fazlasını satamazsın.';
  if (/invalid entity/.test(msg)) return 'Servis bu coini tanımadı.';
  if (/user balance not found/.test(msg)) return 'Kullanıcının bakiye kaydı bulunamadı.';
  return msg || 'İşlem başarısız.';
}

ipcMain.handle('trade:execute', async (_e, { side, name, amount }) => {
  if (!session) return { ok: false, error: 'Oturum yok, tekrar giriş yap.' };
  if (side !== 'buy' && side !== 'sell') return { ok: false, error: 'Geçersiz işlem.' };
  const qty = Number(amount);
  if (!Number.isFinite(qty) || qty <= 0) return { ok: false, error: 'Miktar sıfırdan büyük olmalı.' };

  const { res, data, netError } = await postJSON(
    `${TRADE_ADDR}/${side}/${encodeURIComponent(name)}`,
    { userid: session.userid, amount: qty },
  );
  if (netError) return { ok: false, error: netError };
  if (!res.ok) return { ok: false, error: `Sunucu hatası (${res.status}).` };
  if (data?.err !== undefined || data?.message !== 'done') return { ok: false, error: tradeError(data?.err) };

  let balance = null;
  try { balance = await readBalance(session.userid); } catch { /* bakiye okunamazsa eski değer kalır */ }
  return { ok: true, balance };
});

ipcMain.handle('portfolio:get', async () => {
  if (!session) return { ok: false, error: 'Oturum yok, tekrar giriş yap.' };
  try {
    const [balance, assets] = await Promise.all([
      readBalance(session.userid),
      db().query(
        `SELECT c.cryptname AS name, a.amount
           FROM assets a JOIN crypts c ON c.cryptid = a.cryptid
          WHERE a.userid = $1 AND a.amount > 0
          ORDER BY c.cryptname`,
        [session.userid],
      ),
    ]);
    return {
      ok: true,
      userid: session.userid,
      username: session.username,
      balance,
      assets: assets.rows.map((r) => ({ name: r.name, amount: Number(r.amount) })),
    };
  } catch (err) {
    return { ok: false, error: `Veritabanına ulaşılamadı (${err.code || err.message}).` };
  }
});
ipcMain.handle('market:status', () => ({ ...status, t: Date.now() }));

setInterval(() => {
  const fresh = Date.now() - lastData < STALE_AFTER_MS;
  if (fresh) setStatus({ state: 'up', detail: '' });
  else if (lastError) setStatus({ state: 'down', detail: lastError });
}, 1000);

// Pencere başlığı, arayüzde seçilen temayla aynı olsun.
ipcMain.handle('app:theme', (_e, theme) => {
  if (['light', 'dark', 'system'].includes(theme)) nativeTheme.themeSource = theme;
});

function createWindow() {
  nativeTheme.themeSource = 'light';
  win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 760,
    minHeight: 560,
    autoHideMenuBar: true,
    backgroundColor: '#DCE7F7',
    icon: path.join(__dirname, 'icon.png'),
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
  pool?.end().catch(() => {});
  app.quit();
});
