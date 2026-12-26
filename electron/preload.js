const { contextBridge, ipcRenderer } = require('electron');

function listen(channel, cb) {
  const handler = (_e, msg) => cb(msg);
  ipcRenderer.on(channel, handler);
  return () => ipcRenderer.removeListener(channel, handler);
}

contextBridge.exposeInMainWorld('market', {
  subscribe: (names) => ipcRenderer.invoke('market:subscribe', names),
  getStatus: () => ipcRenderer.invoke('market:status'),
  onPrice: (cb) => listen('market:price', cb),
  onStatus: (cb) => listen('market:status', cb),
});

contextBridge.exposeInMainWorld('auth', {
  login: (username, password) => ipcRenderer.invoke('auth:login', { username, password }),
  register: (username, password) => ipcRenderer.invoke('auth:register', { username, password }),
  getAddress: () => ipcRenderer.invoke('auth:address'),
  logout: () => ipcRenderer.invoke('auth:logout'),
});

contextBridge.exposeInMainWorld('desktop', {
  setTheme: (theme) => ipcRenderer.invoke('app:theme', theme),
});

contextBridge.exposeInMainWorld('trade', {
  buy: (name, amount) => ipcRenderer.invoke('trade:execute', { side: 'buy', name, amount }),
  sell: (name, amount) => ipcRenderer.invoke('trade:execute', { side: 'sell', name, amount }),
  portfolio: () => ipcRenderer.invoke('portfolio:get'),
});
