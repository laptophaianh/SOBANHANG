const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..', 'app', 'www');
let localServer;
function startLocalServer() {
  return new Promise((resolve, reject) => {
    const mime = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8', '.json':'application/json; charset=utf-8', '.webmanifest':'application/manifest+json', '.png':'image/png', '.jpg':'image/jpeg', '.svg':'image/svg+xml' };
    localServer = http.createServer((req, res) => {
      let pathname;
      try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); } catch { res.writeHead(400).end(); return; }
      if (pathname === '/') pathname = '/index.html';
      const file = path.resolve(root, '.' + pathname);
      if (!file.startsWith(root + path.sep) && file !== path.join(root, 'index.html')) { res.writeHead(403).end(); return; }
      fs.readFile(file, (err, data) => { if (err) { res.writeHead(404).end('Not found'); return; }
        res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream', 'X-Content-Type-Options':'nosniff', 'Cache-Control':'no-store' }); res.end(data);
      });
    });
    localServer.once('error', reject);
    localServer.listen(4173, '127.0.0.1', () => resolve());
  });
}
function createWindow() {
  const win = new BrowserWindow({ width:1440, height:920, minWidth:1024, minHeight:700, backgroundColor:'#f4f7fb', webPreferences:{ preload:path.join(__dirname,'preload.cjs'), contextIsolation:true, nodeIntegration:false, sandbox:true } });
  win.loadURL('http://localhost:4173/');
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\/(accounts\.google\.com|www\.google\.com|oauth2\.googleapis\.com)/i.test(url)) return { action:'allow' };
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action:'deny' };
  });
}
app.whenReady().then(async () => { await startLocalServer(); createWindow(); app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); }); });
app.on('before-quit', () => { if (localServer) localServer.close(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
