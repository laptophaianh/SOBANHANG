const { app, BrowserWindow, shell, ipcMain } = require('electron');
const crypto = require('node:crypto');
const path = require('node:path');
const http = require('node:http');
const fs = require('node:fs');
const root = path.resolve(__dirname, '..', 'app', 'www');
let localServer;
let localOrigin = null;
const WINDOWS_DESKTOP_CLIENT_ID = '500659672538-1nc4ho7oh1i0luvonmq6df3ej9u35810.apps.googleusercontent.com';
let WINDOWS_DESKTOP_CLIENT_SECRETS = [
  process.env.HASALE_GOOGLE_CLIENT_SECRET,
  process.env.HASALE_GOOGLE_CLIENT_SECRET_2
].filter(value => typeof value === 'string' && value.trim()).map(value => value.trim());
try {
  const oauthConfig = require('./google-oauth-config.json');
  const configured = Array.isArray(oauthConfig.clientSecrets)
    ? oauthConfig.clientSecrets
    : [oauthConfig.clientSecret];
  WINDOWS_DESKTOP_CLIENT_SECRETS = [...WINDOWS_DESKTOP_CLIENT_SECRETS, ...configured]
    .filter(value => typeof value === 'string' && value.trim())
    .map(value => value.trim())
    .filter((value, index, all) => all.indexOf(value) === index);
} catch (_) { /* Local development may provide OAuth secrets through the environment. */ }
const GOOGLE_DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file';

function base64Url(buffer) { return buffer.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_'); }

async function authorizeGoogleDriveDesktop() {
  if (!WINDOWS_DESKTOP_CLIENT_SECRETS.length) {
    throw new Error('Thiếu Google OAuth Client Secret cho Windows. Hãy cấu hình HASALE_GOOGLE_CLIENT_SECRET (và tùy chọn HASALE_GOOGLE_CLIENT_SECRET_2) trong GitHub Actions rồi build lại EXE.');
  }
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
  let lastFailure = null;
  for (let index = 0; index < WINDOWS_DESKTOP_CLIENT_SECRETS.length; index += 1) {
    const body = new URLSearchParams({
      client_id: WINDOWS_DESKTOP_CLIENT_ID,
      client_secret: WINDOWS_DESKTOP_CLIENT_SECRETS[index],
      code: callback.code,
      code_verifier: verifier,
      grant_type: 'authorization_code',
      redirect_uri: callback.redirectUri
    });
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
    lastFailure = new Error(`HTTP ${response.status}: ${detail}`);
    // A rejected client secret does not consume the authorization code. Try the next
    // enabled secret belonging to this same Desktop OAuth client.
    if (response.status !== 401 && data.error !== 'invalid_client') break;
  }
  throw new Error(`Đổi mã OAuth lấy token thất bại sau khi thử ${WINDOWS_DESKTOP_CLIENT_SECRETS.length} khóa bí mật. Desktop OAuth Client ID đang dùng: ${WINDOWS_DESKTOP_CLIENT_ID}. Phản hồi Google: ${lastFailure ? lastFailure.message : 'Google không trả về access token.'}. Hãy đối chiếu Secret trong GitHub với đúng Client ID này (loại ứng dụng Desktop app); Secret của Web/Android Client không dùng được.`);
}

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
function createWindow() {
  const win = new BrowserWindow({ width:1440, height:920, minWidth:1024, minHeight:700, backgroundColor:'#f4f7fb', icon:path.join(__dirname,'..','assets','hasale.ico'), webPreferences:{ preload:path.join(__dirname,'preload.cjs'), contextIsolation:true, nodeIntegration:false, sandbox:true } });
  win.loadURL(localOrigin + '/');
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\/(accounts\.google\.com|www\.google\.com|oauth2\.googleapis\.com)/i.test(url)) return { action:'allow' };
    if (/^https:\/\//i.test(url)) shell.openExternal(url);
    return { action:'deny' };
  });
}
app.whenReady().then(async () => { await startLocalServer(); createWindow(); app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); }); });
app.on('before-quit', () => { if (localServer) localServer.close(); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
