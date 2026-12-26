const { app, BrowserWindow, shell, ipcMain, session } = require('electron');
const crypto = require('node:crypto');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..', 'app', 'www');
let localServer;
let localOrigin = null;
const WINDOWS_DESKTOP_CLIENT_ID = '500659672538-1nc4ho7oh1i0luvonmq6df3ej9u35810.apps.googleusercontent.com';
// Google documents this as optional for Desktop PKCE, but some client configurations
// return `client_secret is missing`; load the matching Desktop secret from build config.
function getDesktopClientSecret() {
  const candidates = [path.join(__dirname, 'google-oauth-config.json'), path.join(process.resourcesPath || '', 'google-oauth-config.json')];
  for (const file of candidates) {
    try {
      const config = JSON.parse(fs.readFileSync(file, 'utf8'));
      if (config.clientId === WINDOWS_DESKTOP_CLIENT_ID && typeof config.clientSecret === 'string' && config.clientSecret.trim()) return config.clientSecret.trim();
    } catch (_) {}
  }
  return process.env.HASALE_GOOGLE_CLIENT_SECRET || '';
}
const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

function base64Url(buffer) { return buffer.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_'); }

async function authorizeGoogleDriveDesktop() {
  // Native Desktop OAuth is a public-client flow. Use PKCE; do not send a
  // bundled client_secret because Desktop apps cannot keep it confidential.
  const state = base64Url(crypto.randomBytes(32));
  const verifier = base64Url(crypto.randomBytes(48));
  const challenge = base64Url(crypto.createHash('sha256').update(verifier).digest());
  const server = http.createServer();
  let timeout;
  let finished = false;
  const callback = await new Promise((resolve, reject) => {
    const finish = (err, value) => {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      server.close();
      if (err) reject(err); else resolve(value);
    };
    server.on('request', (req, res) => {
      let url;
      try { url = new URL(req.url, 'http://127.0.0.1'); }
      catch { res.writeHead(400).end('Invalid callback'); return; }
      if (req.method !== 'GET' || url.pathname !== '/') { res.writeHead(404).end('Not found'); return; }
      if (url.searchParams.get('state') !== state) {
        res.writeHead(400).end('OAuth state mismatch. You can close this window.');
        finish(new Error('Google OAuth state không khớp. Vui lòng đăng nhập lại.'));
        return;
      }
      const error = url.searchParams.get('error');
      if (error) {
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
          .end('<meta charset="utf-8"><h2>Đăng nhập Google chưa hoàn tất</h2><p>Quay lại HASALE để thử lại.</p>');
        finish(new Error('Google OAuth từ chối yêu cầu: ' + error));
        return;
      }
      const code = url.searchParams.get('code');
      if (!code) { res.writeHead(400).end('Missing authorization code'); finish(new Error('Google không trả về authorization code.')); return; }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        .end('<!doctype html><meta charset="utf-8"><title>HASALE</title><h2>Đăng nhập thành công</h2><p>Bạn có thể đóng cửa sổ này và quay lại HASALE.</p>');
      finish(null, { code, redirectUri: `http://127.0.0.1:${server.address().port}/` });
    });
    server.once('error', err => finish(new Error('Không khởi tạo được cổng OAuth cục bộ: ' + err.message)));
    server.listen(0, '127.0.0.1', async () => {
      const redirectUri = `http://127.0.0.1:${server.address().port}/`;
      const params = new URLSearchParams({
        client_id: WINDOWS_DESKTOP_CLIENT_ID,
        redirect_uri: redirectUri,
        response_type: 'code',
        scope: GOOGLE_DRIVE_SCOPE,
        state,
        code_challenge: challenge,
        code_challenge_method: 'S256',
        access_type: 'offline',
        prompt: 'consent'
      });
      timeout = setTimeout(() => finish(new Error('Hết thời gian chờ đăng nhập Google (5 phút).')), 5 * 60 * 1000);
      try { await shell.openExternal('https://accounts.google.com/o/oauth2/v2/auth?' + params.toString()); }
      catch (e) { finish(new Error('Không mở được trình duyệt để đăng nhập Google: ' + e.message)); }
    });
  });
  const body = new URLSearchParams({
    client_id: WINDOWS_DESKTOP_CLIENT_ID,
    code: callback.code,
    code_verifier: verifier,
    grant_type: 'authorization_code',
    redirect_uri: callback.redirectUri
  });
  const desktopClientSecret = getDesktopClientSecret();
  if (desktopClientSecret) body.set('client_secret', desktopClientSecret);
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body
  });
  const data = await response.json().catch(() => ({}));
  if (response.ok && data.access_token) {
    return { accessToken: data.access_token, expiresIn: Number(data.expires_in || 3600) };
  }
  const detail = data.error_description || data.error || 'Google không trả về access token.';
  throw new Error(`Đổi mã OAuth lấy token thất bại (HTTP ${response.status}): ${detail}. Client ID Desktop: ${WINDOWS_DESKTOP_CLIENT_ID}. Luồng Desktop sử dụng PKCE và Client Secret cấu hình riêng cho Desktop.`);
}

ipcMain.handle('vietsale:create-windows-shortcuts', async (event) => {
  if (process.platform !== 'win32' || !app.isPackaged) return { ok: false, message: 'Chỉ hỗ trợ trên bản HASALE Windows đã cài đặt.' };
  const senderUrl = event.senderFrame?.url || '';
  let senderOrigin = '';
  try { senderOrigin = new URL(senderUrl).origin; } catch (_) {}
  if (!localOrigin || senderOrigin !== localOrigin) throw new Error('Nguồn gọi không hợp lệ.');
  createWindowsShortcuts();
  return { ok: true, message: 'Đã tạo lối tắt HASALE trên Desktop và Start Menu.' };
});
ipcMain.handle('vietsale:google-drive-authorize', async (event) => {
  const senderUrl = event.senderFrame?.url || '';
  let senderOrigin = '';
  try { senderOrigin = new URL(senderUrl).origin; } catch (_) {}
  if (!localOrigin || senderOrigin !== localOrigin) throw new Error('Nguồn gọi đăng nhập không hợp lệ. Hãy mở ứng dụng HASALE chính thức.');
  return authorizeGoogleDriveDesktop();
});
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
    localServer.listen(0, '127.0.0.1', () => {
      localOrigin = `http://127.0.0.1:${localServer.address().port}`;
      resolve();
    });
  });
}
function createWindowsShortcuts() {
  if (process.platform !== 'win32' || !app.isPackaged) return;
  const exe = process.execPath;
  const desktopLink = path.join(app.getPath('desktop'), 'HASALE.lnk');
  const startMenuDir = path.join(app.getPath('appData'), 'Microsoft', 'Windows', 'Start Menu', 'Programs', 'HASALE');
  const startMenuLink = path.join(startMenuDir, 'HASALE.lnk');
  try { fs.mkdirSync(startMenuDir, { recursive: true }); } catch (_) {}
  const details = { target: exe, cwd: path.dirname(exe), description: 'HASALE - Quản lý bán hàng và kho' };
  try { shell.writeShortcutLink(desktopLink, 'create', details); } catch (e) { console.warn('Không tạo được lối tắt Desktop HASALE:', e.message); }
  try { shell.writeShortcutLink(startMenuLink, 'create', details); } catch (e) { console.warn('Không tạo được lối tắt Start Menu HASALE:', e.message); }
}
function createWindow() {
  const win = new BrowserWindow({ width:1440, height:920, minWidth:1024, minHeight:700, backgroundColor:'#f4f7fb', icon:path.join(__dirname,'..','assets','hasale.ico'), webPreferences:{ preload:path.join(__dirname,'preload.cjs'), contextIsolation:true, nodeIntegration:false, sandbox:true } });
  win.loadURL(localOrigin + '/');
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\/(accounts\.google\.com|www\.google\.com|oauth2\.googleapis\.com)/i.test(url)) return { action:'allow' };
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action:'deny' };
  });
}
app.whenReady().then(async () => {
  createWindowsShortcuts();
  await startLocalServer();
  // Older HASALE Windows builds registered a service worker with a fixed cache
  // name. It could keep serving an old index.html after an application update,
  // making the menu highlight change while the visible page stayed stale.
  // Clear only service-worker/cache-storage data; preserve local app data.
  try {
    await session.defaultSession.clearStorageData({ storages: ['serviceworkers', 'cachestorage'] });
  } catch (error) {
    console.warn('Không xóa được bộ nhớ service worker cũ:', error);
  }
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('before-quit', () => { if (localServer) localServer.close(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
