// Expose only the Google Drive authorization action; no general Node APIs are exposed.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vietsaleDesktopAuth', {
  isDesktop: true,
  authorize: () => ipcRenderer.invoke('vietsale:google-drive-authorize'),
  createShortcuts: () => ipcRenderer.invoke('vietsale:create-windows-shortcuts')
});
