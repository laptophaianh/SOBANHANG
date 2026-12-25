// Expose only the Google Drive authorization action; no general Node APIs are exposed.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vietsaleDesktopAuth', {
  authorize: () => ipcRenderer.invoke('vietsale:google-drive-authorize')
});
