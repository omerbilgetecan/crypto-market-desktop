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
