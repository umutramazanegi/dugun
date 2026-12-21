import 'dotenv/config';
import fs from 'fs';
import express from 'express';
import path from 'path';
import multer from 'multer';
import { createServer as createViteServer } from 'vite';
import { initDb, DB_FILE, UPLOAD_DIR } from './server/db';
import { registerRoutes } from './server/routes';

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
