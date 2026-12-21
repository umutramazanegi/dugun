import 'dotenv/config';
import fs from 'fs';
import express from 'express';
import path from 'path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { initDb, DB_FILE, UPLOAD_DIR, getSiteSetting } from './server/db';
import { registerRoutes } from './server/routes';

function maintenancePage(message: string): string {
  const safe = (message || 'Sitemiz kısa süreli bakım çalışmasında. En kısa sürede tekrar hizmetinizdeyiz.')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Bakımdayız · Polimersoft Davetiye</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#faf7f2;color:#2a2119;font-family:system-ui,-apple-system,Segoe UI,sans-serif;padding:24px}main{max-width:480px;text-align:center}.badge{display:inline-flex;align-items:center;gap:8px;border:1px solid #e2d3bf;border-radius:999px;padding:6px 14px;font-size:12px;font-weight:700;color:#9a7b4f;background:#fff}.dot{width:7px;height:7px;border-radius:50%;background:#c9a36a}h1{margin:18px 0 10px;font-size:28px;line-height:1.2}p{margin:0;color:#6b5a47;line-height:1.6}.info{margin-top:24px;font-size:13px;color:#8a7864}</style></head>
<body><main><div class="badge"><span class="dot"></span>Bakım modu</div><h1>Kısa bir bakım çalışması yapıyoruz</h1><p>${safe}</p><p class="info">Polimersoft &middot; Gaziosmanpaşa, İstanbul &middot; +90 543 507 33 42 &middot; info@polimersoft.com</p></main></body></html>`;
}

const app = express();
const PORT = Number(process.env.PORT || 3000);

fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    // Never trust the original name; derive a safe extension from the MIME type.
    const ext = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
      'image/gif': 'gif',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov',
    }[file.mimetype] || 'bin';
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 60 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok = [
      'image/jpeg', 'image/png', 'image/webp', 'image/gif',
      'video/mp4', 'video/webm', 'video/quicktime',
    ].includes(file.mimetype);
    if (!ok) return cb(new Error('Desteklenmeyen dosya türü'));
    cb(null, true);
  },
});

app.disable('x-powered-by');
app.use(express.json({ limit: '8mb' }));
app.use(express.urlencoded({ extended: true, limit: '8mb' }));

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Visitor photos/videos, served with long cache since filenames are unique.
app.use('/media', express.static(UPLOAD_DIR, { maxAge: '30d', index: false, dotfiles: 'deny' }));

initDb();

// Bakım modu: süper admin paneli ve API'ler açık kalır, ziyaretçiler bakım ekranı görür.
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  const p = req.path || '/';
  if (
    p.startsWith('/api') ||
    p === '/super-admin' || p.startsWith('/super-admin/') ||
    p === '/login' || p.startsWith('/login/') ||
    p === '/panel' || p.startsWith('/panel/') ||
    p.startsWith('/media/') || p.startsWith('/assets/') ||
    p.startsWith('/@') || p.startsWith('/src/') || p.startsWith('/node_modules/') ||
    /\.[a-z0-9]+$/i.test(p)
  ) return next();
  if (getSiteSetting('maintenance_mode', '0') !== '1') return next();
  res.status(503);
  res.setHeader('Retry-After', '3600');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(maintenancePage(getSiteSetting('maintenance_message', '')));
});

// Multipart route needs multer before the router handler handles the body.
app.post('/api/public/memory/:slug', upload.single('file'));
registerRoutes(app);

// Multer and body-parser failures must answer in JSON, never an HTML stack page.
app.use((err: Error & { code?: string }, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!err) return next();
  const isUpload = err.message === 'Desteklenmeyen dosya türü' || err.code === 'LIMIT_FILE_SIZE';
  if (isUpload) {
    const message = err.code === 'LIMIT_FILE_SIZE'
      ? 'Dosya çok büyük. En fazla 60 MB yükleyebilirsiniz.'
      : 'Yalnızca JPG, PNG, WEBP, GIF görsel veya MP4, WEBM video yükleyebilirsiniz.';
    return res.status(400).json({ error: message });
  }
  console.error('[Unhandled]', err);
  res.status(500).json({ error: 'Beklenmeyen bir hata oluştu.' });
});

async function start() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use((req, res, next) => {
      if (/\.map$/i.test(req.path)) return res.status(404).end();
      next();
    });
    app.use(express.static(distPath, { maxAge: '1h', index: false }));
    app.get('*', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Polimersoft Davetiye SaaS listening on :${PORT}`);
    console.log(`SQLite: ${DB_FILE}`);
  });
}

start().catch((error) => {
  console.error('Fatal startup error:', error);
  process.exit(1);
});
