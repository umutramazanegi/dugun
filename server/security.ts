import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { Request, Response } from 'express';

function jwtSecret(): string {
  const value = process.env.JWT_SECRET;
  if (!value || !value.trim()) {
    throw new Error('JWT_SECRET ortam değişkeni tanımlı değil. Sunucuyu başlatmadan önce güçlü bir JWT_SECRET ayarlayın.');
  }
  return value;
}

function appSecret(): string {
  const value = process.env.APP_SECRET || process.env.JWT_SECRET;
  if (!value || !value.trim()) {
    throw new Error('APP_SECRET ortam değişkeni tanımlı değil. Sunucuyu başlatmadan önce güçlü bir APP_SECRET ayarlayın.');
  }
  return value;
}

export const COOKIE_NAME = 'ps_davetiye_session';

export type ImpersonationInfo = {
  adminId: string;
  adminEmail: string;
  exp: number;
};

export type SessionPayload = {
  userId: string;
  tenantId: string;
  role: 'super_admin' | 'owner' | 'staff';
  sv?: number;
  imp?: ImpersonationInfo;
};

export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function signSession(payload: SessionPayload, expiresInSeconds?: number): string {
  return jwt.sign(payload, jwtSecret(), {
    expiresIn: expiresInSeconds && expiresInSeconds > 0 ? expiresInSeconds : '30d',
  });
}

export function verifySession(token: string): SessionPayload | null {
  const secret = jwtSecret();
  try {
    return jwt.verify(token, secret) as SessionPayload;
  } catch {
    return null;
  }
}

export function isImpersonationValid(payload: SessionPayload): boolean {
  if (!payload.imp) return true;
  const { adminId, adminEmail, exp } = payload.imp;
  if (!adminId || !adminEmail || typeof exp !== 'number') return false;
  return exp > Date.now();
}

export function setSessionCookie(req: Request, res: Response, payload: SessionPayload): void {
  const maxAge = payload.imp
    ? Math.max(1, payload.imp.exp - Date.now())
    : SESSION_TTL_MS;
  res.cookie(COOKIE_NAME, signSession(payload, Math.ceil(maxAge / 1000)), {
    httpOnly: true,
    secure: req.protocol === 'https' || req.headers['x-forwarded-proto'] === 'https',
    sameSite: 'strict',
    maxAge,
    path: '/',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, { path: '/' });
}

function parseCookies(header: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i === -1) continue;
    out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return out;
}

export function readSession(req: Request): SessionPayload | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    const fromHeader = verifySession(auth.slice(7));
    if (fromHeader && isImpersonationValid(fromHeader)) return fromHeader;
  }
  const token = parseCookies(req.headers.cookie)[COOKIE_NAME];
  const fromCookie = token ? verifySession(token) : null;
  if (!fromCookie || !isImpersonationValid(fromCookie)) return null;
  return fromCookie;
}

// ---------- Secret encryption at rest ----------

function secretKey(): Buffer {
  return crypto.createHash('sha256').update(appSecret()).digest();
}

export function encryptJson(value: unknown): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', secretKey(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64');
}

export function decryptJson<T = unknown>(blob: string | null | undefined): T | null {
  if (!blob) return null;
  try {
    const raw = Buffer.from(blob, 'base64');
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const data = raw.subarray(28);
    const decipher = crypto.createDecipheriv('aes-256-gcm', secretKey(), iv);
    decipher.setAuthTag(tag);
    const out = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
    return JSON.parse(out) as T;
  } catch {
    return null;
  }
}

const SECRET_PREFIX = 'enc:v1:';

/** Encrypts a single secret string for storage at rest. */
export function encryptSecret(plain: string): string {
  if (!plain) return '';
  return SECRET_PREFIX + encryptJson(plain);
}

/** Decrypts a stored secret; legacy plaintext values are returned transparently. */
export function decryptSecret(stored: string | null | undefined): string {
  if (!stored) return '';
  if (!stored.startsWith(SECRET_PREFIX)) return stored;
  const value = decryptJson<unknown>(stored.slice(SECRET_PREFIX.length));
  return typeof value === 'string' ? value : '';
}

export function maskSecret(value: string | undefined | null): string {
  if (!value) return '';
  if (value.startsWith(SECRET_PREFIX)) return '••••••••';
  const s = String(value);
  if (s.length <= 4) return '••••';
  return `${s.slice(0, 2)}••••••${s.slice(-2)}`;
}

// ---------- CAPTCHA (built-in SVG, no third-party dependency) ----------

type CaptchaEntry = { answer: string; expires: number };
const captchaStore = new Map<string, CaptchaEntry>();

function randomCode(len = 5): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) out += alphabet[crypto.randomInt(alphabet.length)];
  return out;
}

export function createCaptcha(): { id: string; svg: string } {
  const id = crypto.randomUUID();
  const code = randomCode();
  captchaStore.set(id, { answer: code, expires: Date.now() + 5 * 60 * 1000 });
  for (const [k, v] of captchaStore) if (v.expires < Date.now()) captchaStore.delete(k);

  const width = 150;
  const height = 52;
  const chars = code
    .split('')
    .map((ch, i) => {
      const x = 18 + i * 25;
      const y = 34 + (crypto.randomInt(9) - 4);
      const rot = crypto.randomInt(28) - 14;
      return `<text x="${x}" y="${y}" font-size="25" font-family="Georgia,serif" font-weight="700" fill="#3f2d22" transform="rotate(${rot} ${x} ${y})">${ch}</text>`;
    })
    .join('');
  const noise = Array.from({ length: 5 })
    .map(() => {
      const x1 = crypto.randomInt(width);
      const y1 = crypto.randomInt(height);
      const x2 = crypto.randomInt(width);
      const y2 = crypto.randomInt(height);
      return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#b9a48f" stroke-width="1.1" opacity="0.7"/>`;
    })
    .join('');

  return {
    id,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="captcha"><rect width="${width}" height="${height}" rx="10" fill="#f6efe6"/>${noise}${chars}</svg>`,
  };
}

export function verifyCaptcha(id: string | undefined, answer: string | undefined): boolean {
  if (!id || !answer) return false;
  const entry = captchaStore.get(id);
  if (!entry) return false;
  captchaStore.delete(id);
  if (entry.expires < Date.now()) return false;
  return entry.answer.toUpperCase() === answer.trim().toUpperCase();
}

// ---------- Cloudflare Turnstile (env ile otomatik aktif) ----------

export function turnstileConfigured(): boolean {
  return !!(process.env.TURNSTILE_SECRET_KEY && (process.env.TURNSTILE_SITE_KEY || process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY));
}

export function turnstileSiteKey(): string | undefined {
  return process.env.TURNSTILE_SITE_KEY || process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || undefined;
}

export async function verifyTurnstile(token: string | undefined, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || !token) return false;
  try {
    const form = new URLSearchParams();
    form.set('secret', secret);
    form.set('response', token);
    if (ip && ip !== 'unknown') form.set('remoteip', ip);
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch {
    return false;
  }
}

/** Turnstile yapılandırılmışsa onu, değilse yerleşik SVG CAPTCHA'yı doğrular. */
export async function checkCaptcha(req: Request): Promise<boolean> {
  const body = (req.body || {}) as Record<string, unknown>;
  if (turnstileConfigured()) {
    return verifyTurnstile(typeof body.turnstileToken === 'string' ? body.turnstileToken : undefined, clientIp(req));
  }
  return verifyCaptcha(
    typeof body.captchaId === 'string' ? body.captchaId : undefined,
    typeof body.captcha === 'string' ? body.captcha : undefined,
  );
}

// ---------- Rate limiting ----------

type Bucket = { count: number; reset: number };
const buckets = new Map<string, Bucket>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || b.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return true;
  }
  if (b.count >= limit) return false;
  b.count += 1;
  return true;
}

export function clientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length) return fwd.split(',')[0].trim();
  return req.socket.remoteAddress || 'unknown';
}

// ---------- Input hygiene ----------

export function clean(value: unknown, max = 2000): string {
  if (value === null || value === undefined) return '';
  return String(value).trim().slice(0, max);
}

/** Guard against CSV formula injection in exports. */
export function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

/** Only plain, URL-safe slugs leave the API. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ı/g, 'i').replace(/ö/g, 'o')
    .replace(/ş/g, 's').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

export const ALLOWED_IMAGE = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
export const ALLOWED_VIDEO = ['video/mp4', 'video/webm', 'video/quicktime'];
