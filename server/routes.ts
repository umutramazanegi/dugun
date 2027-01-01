import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { Express, NextFunction, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import QRCode from 'qrcode';
import { audit, getDb, getSiteSettings, nowIso, setSiteSetting, UPLOAD_DIR } from './db';
import {
  ALLOWED_IMAGE,
  ALLOWED_VIDEO,
  clean,
  clearSessionCookie,
  clientIp,
  createCaptcha,
  checkCaptcha,
  csvCell,
  decryptSecret,
  encryptSecret,
  maskSecret,
  rateLimit,
  readSession,
  setSessionCookie,
  slugify,
  turnstileConfigured,
  turnstileSiteKey,
  verifyCaptcha,
  type SessionPayload,
} from './security';
import {
  licenseStatus,
  limitsSummary,
  mediaLimit,
  mediaUsage,
  planOf,
  rsvpLimit,
  rsvpUsage,
  tenantPlan,
  eventLimit,
  eventUsage,
  featureOn,
  getTempFullAccess,
  tenantBasePlan,
  uuid,
} from './licensing';
import {
  GOOGLE_STATE_COOKIE,
  buildGoogleAuthUrl,
  createOAuthState,
  exchangeGoogleCode,
  googleConfig,
  googleRedirectUri,
  isSecureRequest,
  oauthStateMatches,
  readCookie,
  requestOrigin,
  uniqueUsername,
  unusablePasswordHash,
} from './googleAuth';
import { PLANS, PLAN_ORDER, type PlanId } from '../src/shared/plans';
import { mailShell, sendMail } from './mailer';

type Authed = Request & { session: SessionPayload };

const fail = (res: Response, status: number, error: string, code?: string) => res.status(status).json({ error, code });

const CONTACT_SUBJECTS: Record<string, string> = {
  'genel-bilgi': 'Genel Bilgi',
  'paket-lisans': 'Paket & Lisans',
  'teknik-destek': 'Teknik Destek',
  'oneri': 'Öneri',
};

const EMAIL_RE = /^[^\s@<>"',;:]+@[^\s@<>"',;:]+\.[^\s@<>"',;:]{2,}$/;

/** Strips markup and control characters before a value is stored or mailed. */
function plainText(value: unknown, max: number, multiline = false): string {
  let s = clean(value, max)
    .replace(/<(script|style)[\s\S]*?<\/\1\s*>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');
  s = multiline ? s.replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ');
  return s.trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

type SessionUserRow = {
  id: string;
  tenant_id: string;
  username: string;
  email: string | null;
  role: SessionPayload['role'];
  is_active: number;
  must_change_password: number;
  session_version: number;
};

function loadSessionUser(userId: string): SessionUserRow | undefined {
  return getDb()
    .prepare(
      'SELECT id, tenant_id, username, email, role, is_active, must_change_password, session_version FROM users WHERE id = ?',
    )
    .get(userId) as SessionUserRow | undefined;
}

/** Loads the session, checks the account is active and the token matches its session_version. */
function resolveSession(req: Request): { session: SessionPayload; user: SessionUserRow } | null {
  const session = readSession(req);
  if (!session) return null;
  const user = loadSessionUser(session.userId);
  if (!user || !user.is_active) return null;
  if ((session.sv ?? 0) !== (user.session_version ?? 0)) return null;
  return { session, user };
}

const MUST_CHANGE_ALLOWED = new Set(['/api/auth/change-password', '/api/auth/logout', '/api/auth/me']);

function requireAuth(req: Request, res: Response, next: NextFunction) {
  const resolved = resolveSession(req);
  if (!resolved) return fail(res, 401, 'Oturum geçersiz. Lütfen tekrar giriş yapın.');
  const { session, user } = resolved;
  if (user.must_change_password === 1) {
    const allowed = MUST_CHANGE_ALLOWED.has(req.path) || (req.path === '/api/impersonation/stop' && !!session.imp);
    if (!allowed) return fail(res, 403, 'MUST_CHANGE_PASSWORD', 'MUST_CHANGE_PASSWORD');
  }
  (req as Authed).session = session;
  next();
}

function requireSuper(req: Request, res: Response, next: NextFunction) {
  const resolved = resolveSession(req);
  if (!resolved) return fail(res, 401, 'Oturum geçersiz. Lütfen tekrar giriş yapın.');
  const { session, user } = resolved;
  if (!session.imp && session.role !== 'super_admin') return fail(res, 403, 'Bu alan için yetkiniz yok.');
  if (session.imp) return fail(res, 403, 'Bu işlem impersonation oturumunda yapılamaz.');
  if (user.role !== 'super_admin') return fail(res, 403, 'Bu alan için yetkiniz yok.');
  (req as Authed).session = session;
  next();
}

// ---------- Account deletion helpers ----------

const TENANT_SCOPED_TABLES = [
  'memories',
  'guests',
  'tables_plan',
  'events',
  'licenses',
  'upgrade_requests',
  'audit_logs',
  'orders',
];

function purgeTenantData(tenantId: string): void {
  const db = getDb();
  const memoryUrls = db.prepare('SELECT url FROM memories WHERE tenant_id = ?').all(tenantId) as { url: string }[];
  const files: string[] = [];
  for (const row of memoryUrls) {
    if (typeof row.url === 'string' && row.url.startsWith('/media/')) {
      const name = path.basename(row.url);
      if (name && name !== '.' && name !== '..') files.push(path.join(UPLOAD_DIR, name));
    }
  }
  const tx = db.transaction(() => {
    const userIds = db.prepare('SELECT id FROM users WHERE tenant_id = ?').all(tenantId) as { id: string }[];
    for (const u of userIds) db.prepare('DELETE FROM otp_codes WHERE user_id = ?').run(u.id);
    for (const table of TENANT_SCOPED_TABLES) {
      db.prepare(`DELETE FROM ${table} WHERE tenant_id = ?`).run(tenantId);
    }
    db.prepare('DELETE FROM users WHERE tenant_id = ?').run(tenantId);
    db.prepare('DELETE FROM tenants WHERE id = ?').run(tenantId);
  });
  tx();
  for (const file of files) {
    try {
      if (file.startsWith(UPLOAD_DIR + path.sep) && fs.existsSync(file)) fs.unlinkSync(file);
    } catch {
      /* dosya silinemezse hesap silme işlemi engellenmez */
    }
  }
}

function planChangeType(current: string | null | undefined, requested: PlanId): 'upgrade' | 'downgrade' | 'same' {
  const cur = PLAN_ORDER.indexOf((current as PlanId) || 'trial');
  const req = PLAN_ORDER.indexOf(requested);
  if (req === cur) return 'same';
  return req > cur ? 'upgrade' : 'downgrade';
}

function grantLicense(tenantId: string, plan: PlanId, mode: 'extend' | 'supersede'): void {
  const db = getDb();
  const now = new Date();
  const active = db.prepare("SELECT * FROM licenses WHERE tenant_id = ? AND status='active' ORDER BY end_date DESC LIMIT 1").get(tenantId) as
    | { end_date: string }
    | undefined;
  db.transaction(() => {
    let start = now;
    if (mode === 'extend' && active) {
      const currentEnd = new Date(active.end_date);
      start = currentEnd > now ? currentEnd : now;
    }
    db.prepare("UPDATE licenses SET status='superseded' WHERE tenant_id = ? AND status='active'").run(tenantId);
    const end = new Date(start.getTime() + PLANS[plan].days * 86400000);
    db.prepare('INSERT INTO licenses (id,tenant_id,plan,status,start_date,end_date,created_at) VALUES (?,?,?,?,?,?,?)')
      .run(uuid(), tenantId, plan, 'active', start.toISOString(), end.toISOString(), nowIso());
    if (PLANS[plan].features.memoryWall) {
      db.prepare('UPDATE events SET allow_memory_wall = 1 WHERE tenant_id = ?').run(tenantId);
    }
  })();
}

function superActor(session: SessionPayload): { id: string; email: string } {
  const row = getDb().prepare('SELECT email, username FROM users WHERE id = ?').get(session.userId) as
    | { email: string | null; username: string }
    | undefined;
  return { id: session.userId, email: row?.email || row?.username || session.userId };
}

/** Strong human-readable password: 12-14 chars, no ambiguous 0/O/o/l/I/1, all four classes. */
function generateStrongPassword(length = 14): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghjkmnpqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#$%^&*?-_=+';
  const all = upper + lower + digits + symbols;
  const len = Math.min(14, Math.max(12, length));
  const pick = (alphabet: string) => alphabet[crypto.randomInt(alphabet.length)];
  const chars = [pick(upper), pick(lower), pick(digits), pick(symbols)];
  while (chars.length < len) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

type TargetUserRow = {
  id: string;
  tenant_id: string;
  username: string;
  email: string | null;
  role: SessionPayload['role'];
  is_active: number;
  must_change_password: number;
  session_version: number;
  password?: string;
  email_verified?: number;
};

/** Resolves a super-admin target: accepts a user id or a tenant id (then picks its owner). */
function findTargetUser(rawId: string): TargetUserRow | undefined {
  const id = String(rawId || '');
  if (!id) return undefined;
  const byUser = getDb()
    .prepare(
      'SELECT id, tenant_id, username, email, role, is_active, must_change_password, session_version FROM users WHERE id = ?',
    )
    .get(id) as TargetUserRow | undefined;
  if (byUser) return byUser;
  const owner = getDb()
    .prepare(
      "SELECT id, tenant_id, username, email, role, is_active, must_change_password, session_version FROM users WHERE tenant_id = ? AND role = 'owner' ORDER BY created_at ASC LIMIT 1",
    )
    .get(id) as TargetUserRow | undefined;
  if (owner) return owner;
  return getDb()
    .prepare(
      "SELECT id, tenant_id, username, email, role, is_active, must_change_password, session_version FROM users WHERE tenant_id = ? AND role != 'super_admin' ORDER BY created_at ASC LIMIT 1",
    )
    .get(id) as TargetUserRow | undefined;
}

function adminAudit(
  actor: { id: string; email: string },
  targetId: string | null,
  action: string,
  details: Record<string, unknown>,
): void {
  getDb()
    .prepare(
      'INSERT INTO AdminAuditLogs (actor_id, actor_email, target_id, action, details, created_at) VALUES (?,?,?,?,?,?)',
    )
    .run(actor.id, actor.email, targetId, action, JSON.stringify(details).slice(0, 2000), nowIso());
}

function resolveTenantId(rawId: string): string | null {
  const db = getDb();
  const tenant = db.prepare('SELECT id FROM tenants WHERE id = ?').get(rawId) as { id: string } | undefined;
  if (tenant) return tenant.id;
  const user = db.prepare('SELECT tenant_id FROM users WHERE id = ?').get(rawId) as
    | { tenant_id: string | null }
    | undefined;
  return user?.tenant_id || null;
}

function issueOtp(userId: string, email: string | null) {
  const db = getDb();
  const code = String(crypto.randomInt(100000, 1000000));
  db.prepare('DELETE FROM otp_codes WHERE user_id = ?').run(userId);
  db.prepare('INSERT INTO otp_codes (id,user_id,code_hash,expires_at,attempts,created_at) VALUES (?,?,?,?,0,?)').run(
    uuid(), userId, bcrypt.hashSync(code, 10), new Date(Date.now() + 10 * 60 * 1000).toISOString(), nowIso(),
  );

  const site = getSiteSettings();
  if (!email || !site.smtp_host) {
    db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(userId);
    console.warn(`[OTP] SMTP yok, ${email || userId} otomatik doğrulandı. Kod: ${code}`);
    return { autoVerified: true, devCode: process.env.NODE_ENV !== 'production' ? code : undefined };
  }

  void sendMail(
    email,
    'Polimersoft doğrulama kodunuz',
    `Doğrulama kodunuz: ${code}\n\nKod 10 dakika geçerlidir.\n\nE-postayı gelen kutunuzda göremiyorsanız spam / gereksiz klasörünü kontrol edin.`,
    mailShell('E-posta doğrulama', `<p>Doğrulama kodunuz:</p><p style="font-size:30px;letter-spacing:8px;font-weight:700;color:#2f2620">${code}</p><p>Kod 10 dakika geçerlidir.</p>`),
  ).then((r) => { if (!r.success) console.error('[OTP] gönderilemedi:', r.detail); });

  return { autoVerified: false, devCode: undefined };
}

interface IntroRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  video_url: string;
  poster_url: string | null;
  tone: string;
  duration_seconds: number | null;
}

function publicIntroVideo(event: Record<string, any>): IntroRow | null {
  const db = getDb();
  const raw = event.intro_video;
  // NULL → use the default opening; empty string or "__none__" → explicitly disabled.
  if (typeof raw === 'string' && (raw.trim() === '' || raw.trim() === '__none__')) return null;
  const selected = typeof raw === 'string' ? raw.trim() : '';
  const row = (selected
    ? db.prepare('SELECT id, slug, title, description, video_url, poster_url, tone, duration_seconds FROM IntroVideos WHERE slug = ? AND is_active = 1').get(selected)
    : db.prepare('SELECT id, slug, title, description, video_url, poster_url, tone, duration_seconds FROM IntroVideos WHERE is_active = 1 AND show_on_homepage = 1 ORDER BY sort_order ASC LIMIT 1').get()) as
    | IntroRow
    | undefined;
  return row || null;
}

function publicEventPayload(slug: string) {
  const db = getDb();
  const event = db.prepare('SELECT * FROM events WHERE slug = ? AND is_published = 1').get(slug) as
    | Record<string, any>
    | undefined;
  if (!event) return null;
  const tenant = db.prepare('SELECT name, white_label FROM tenants WHERE id = ?').get(event.tenant_id) as
    | { name: string; white_label: number }
    | undefined;
  const plan = planOf(event.tenant_id);

  const memories = db
    .prepare("SELECT id, guest_name, type, url, message, created_at FROM memories WHERE event_id = ? AND status = 'approved' ORDER BY created_at DESC LIMIT 120")
    .all(event.id);

  const stats = db
    .prepare(
      `SELECT COALESCE(SUM(CASE WHEN status='yes' THEN adults+children ELSE 0 END),0) AS attending,
              COUNT(*) AS responses FROM guests WHERE event_id = ?`,
    )
    .get(event.id) as { attending: number; responses: number };

  return {
    event: {
      id: event.id,
      slug: event.slug,
      type: event.type,
      title: event.title,
      brideName: event.bride_name,
      groomName: event.groom_name,
      brideParents: event.bride_parents,
      groomParents: event.groom_parents,
      eventAt: event.event_at,
      venueName: event.venue_name,
      venueAddress: event.venue_address,
      mapUrl: event.map_url,
      kinaAt: event.kina_at,
      kinaVenue: event.kina_venue,
      theme: event.theme,
      palette: event.palette,
      fontPair: event.font_pair,
      introVideo: publicIntroVideo(event),
      heroPhoto: event.hero_photo,
      gallery: safeJson(event.gallery_images, []),
      audioUrl: event.audio_url,
      story: event.story,
      timeline: safeJson(event.timeline, []),
      invitationText: event.invitation_text,
      showCountdown: Boolean(event.show_countdown),
      showGift: Boolean(event.show_gift),
      iban: event.iban,
      ibanHolder: event.iban_holder,
      allowMemoryWall: Boolean(event.allow_memory_wall) && plan.features.memoryWall,
    },
    host: tenant?.name || 'Polimersoft',
    whiteLabel: Boolean(tenant?.white_label) && plan.features.whiteLabel,
    memories,
    stats: { attending: stats.attending, responses: stats.responses },
    capabilities: {
      countdown: plan.features.countdown,
      music: plan.features.music,
      multiLanguage: plan.features.multiLanguage,
      memoryWall: plan.features.memoryWall,
    },
  };
}

function safeJson(value: unknown, fallback: unknown) {
  if (!value) return fallback;
  try {
    return JSON.parse(String(value));
  } catch {
    return fallback;
  }
}

const EXCLUDE_EMAILS_MAX_CHARS = 8000;
const EXCLUDE_EMAILS_MAX_ITEMS = 500;

function parseExcludeEmailRules(raw: unknown): string[] {
  let text = '';
  if (typeof raw === 'string') text = raw;
  else if (Array.isArray(raw)) text = raw.filter((v) => typeof v === 'string').join(',');
  else return [];
  if (text.length > EXCLUDE_EMAILS_MAX_CHARS) text = text.slice(0, EXCLUDE_EMAILS_MAX_CHARS);
  const rules: string[] = [];
  for (const part of text.split(',')) {
    const rule = part.trim().toLowerCase();
    if (!rule) continue;
    rules.push(rule);
    if (rules.length >= EXCLUDE_EMAILS_MAX_ITEMS) break;
  }
  return rules;
}

function matchesExcludeEmail(value: unknown, rules: string[]): boolean {
  if (!rules.length) return false;
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!email) return false;
  const at = email.lastIndexOf('@');
  const domain = at >= 0 ? email.slice(at + 1) : '';
  for (const rule of rules) {
    if (rule.startsWith('*@')) {
      if (domain && domain === rule.slice(2)) return true;
    } else if (rule.startsWith('@')) {
      if (domain && domain === rule.slice(1)) return true;
    } else if (rule.includes('@')) {
      if (email === rule) return true;
    } else if (domain && domain === rule) {
      return true;
    }
  }
  return false;
}

export function registerRoutes(app: Express): void {
  const db = getDb();

  app.get('/api/health', (_req, res) => res.json({ ok: true, time: nowIso() }));

  // Sunucudan sunucuya bakım modu ucu (x-hub-secret)
  const hubMaintSecretOk = (req: Request): boolean => {
    const expected = String(process.env.HUB_STATS_SECRET || '').trim();
    const provided = Array.isArray(req.headers['x-hub-secret'])
      ? req.headers['x-hub-secret'][0] || ''
      : req.headers['x-hub-secret'] || '';
    if (!expected || !provided) return false;
    const a = crypto.createHash('sha256').update(provided).digest();
    const b = crypto.createHash('sha256').update(expected).digest();
    return crypto.timingSafeEqual(a, b);
  };
  app.get('/api/hub/maintenance', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!hubMaintSecretOk(req)) return res.status(401).json({ error: 'Unauthorized' });
    const s = getSiteSettings();
    res.json({ mode: s.maintenance_mode === '1', message: s.maintenance_message || '' });
  });
  app.post('/api/hub/maintenance', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (!hubMaintSecretOk(req)) return res.status(401).json({ error: 'Unauthorized' });
    const body = req.body || {};
    const mode = body.mode === true || body.mode === '1' || body.mode === 1;
    const current = getSiteSettings();
    const message = String(body.message ?? current.maintenance_message ?? '').slice(0, 500) || current.maintenance_message || '';
    setSiteSetting('maintenance_mode', mode ? '1' : '0');
    if (message) setSiteSetting('maintenance_message', message);
    res.json({ ok: true, mode, message });
  });

  // Sunucudan sunucuya salt-okunur istatistik ucu: oturum, origin/CSRF ve lisans kapısı yok;
  // yalnızca x-hub-secret başlığı ile korunur. Bakım modu /api altını zaten muaf tutar.
  app.get('/api/hub/stats', (req, res) => {
    const expected = (process.env.HUB_STATS_SECRET || '').trim();
    const provided = Array.isArray(req.headers['x-hub-secret'])
      ? req.headers['x-hub-secret'][0] || ''
      : req.headers['x-hub-secret'] || '';
    const a = crypto.createHash('sha256').update(provided).digest();
    const b = crypto.createHash('sha256').update(expected).digest();
    if (!expected || !crypto.timingSafeEqual(a, b)) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const hubDb = getDb();
    const empty = {
      project: 'dugun',
      status: 'degraded',
      totalUsers: 0,
      activeLicenses: 0,
      trialUsers: 0,
      newUsers7d: 0,
      excludedUsers: 0,
      pendingRequests: 0,
      unreadMessages: 0,
      recentUsers: [] as { name: string; email: string; status: string; date: string }[],
      recentRequests: [] as { id: string | number; name: string; email: string; type: string; date: string; detail: string }[],
      recentMessages: [] as { id: string | number; name: string; email: string; subject: string; message: string; read: boolean; date: string }[],
      dailyTrend: [] as { date: string; count: number }[],
    };

    try {
      const excludeRules = parseExcludeEmailRules(req.query.exclude_emails);
      const excludeActive = excludeRules.length > 0;
      const excludedTenantIds = new Set<string>();
      const excludedCreatedAt: string[] = [];
      if (excludeActive) {
        const ownerRows = hubDb
          .prepare(
            `SELECT t.id, t.owner_email, t.created_at,
                    (SELECT u.email FROM users u WHERE u.tenant_id = t.id AND u.role = 'owner' ORDER BY u.created_at LIMIT 1) AS owner_user_email
             FROM tenants t WHERE t.id != 'platform'`,
          )
          .all() as Array<{ id: string; owner_email: string | null; created_at: string | null; owner_user_email: string | null }>;
        for (const row of ownerRows) {
          if (matchesExcludeEmail(row.owner_email, excludeRules) || matchesExcludeEmail(row.owner_user_email, excludeRules)) {
            excludedTenantIds.add(String(row.id));
            excludedCreatedAt.push(String(row.created_at ?? ''));
          }
        }
      }
      const excludedUsers = excludedTenantIds.size;

      const now = nowIso();
      const count = (sql: string, ...args: unknown[]) => (hubDb.prepare(sql).get(...args) as { c: number }).c;
      const istanbulDate = (iso: string | null | undefined): string => {
        const ms = iso ? new Date(iso).getTime() : NaN;
        if (!Number.isFinite(ms)) return '';
        const parts = new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Europe/Istanbul', year: 'numeric', month: '2-digit', day: '2-digit',
        }).formatToParts(new Date(ms));
        const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
        return `${get('year')}-${get('month')}-${get('day')}`;
      };
      const today = istanbulDate(now);
      const trendDates: string[] = [];
      for (let i = 6; i >= 0; i--) {
        const ms = Date.now() - i * 86400000;
        trendDates.push(istanbulDate(new Date(ms).toISOString()));
      }
      const sevenDaysAgo = new Date(Date.now() - 7 * 86400000).toISOString();

      const totalUsers = count("SELECT COUNT(*) AS c FROM tenants WHERE id != 'platform'") - excludedUsers;
      const activeLicenses = excludeActive
        ? (hubDb
            .prepare(
              `SELECT t.id FROM tenants t WHERE t.id != 'platform' AND (
                 (t.temp_full_access_until IS NOT NULL AND t.temp_full_access_until > ?)
                 OR EXISTS (SELECT 1 FROM licenses l WHERE l.tenant_id = t.id AND l.status = 'active' AND l.start_date <= ? AND l.end_date >= ?)
               )`,
            )
            .all(now, now, now) as Array<{ id: string }>).filter((r) => !excludedTenantIds.has(String(r.id))).length
        : count(
            `SELECT COUNT(*) AS c FROM tenants t WHERE t.id != 'platform' AND (
               (t.temp_full_access_until IS NOT NULL AND t.temp_full_access_until > ?)
               OR EXISTS (SELECT 1 FROM licenses l WHERE l.tenant_id = t.id AND l.status = 'active' AND l.start_date <= ? AND l.end_date >= ?)
             )`,
            now, now, now,
          );
      const trialUsers = excludeActive
        ? (hubDb
            .prepare(
              `SELECT DISTINCT l.tenant_id FROM licenses l JOIN tenants t ON t.id = l.tenant_id
               WHERE t.id != 'platform' AND l.plan = 'trial' AND l.status = 'active' AND l.start_date <= ? AND l.end_date >= ?`,
            )
            .all(now, now) as Array<{ tenant_id: string }>).filter((r) => !excludedTenantIds.has(String(r.tenant_id))).length
        : count(
            `SELECT COUNT(DISTINCT l.tenant_id) AS c FROM licenses l JOIN tenants t ON t.id = l.tenant_id
             WHERE t.id != 'platform' AND l.plan = 'trial' AND l.status = 'active' AND l.start_date <= ? AND l.end_date >= ?`,
            now, now,
          );
      const newUsers7d =
        count("SELECT COUNT(*) AS c FROM tenants WHERE id != 'platform' AND created_at >= ?", sevenDaysAgo) -
        excludedCreatedAt.filter((createdAt) => createdAt >= sevenDaysAgo).length;

      let pendingRequests = 0;
      let recentRequests = empty.recentRequests;
      try {
        pendingRequests = count("SELECT COUNT(*) AS c FROM upgrade_requests WHERE status = 'pending'");
        const requestRows = hubDb
          .prepare(
            `SELECT r.id, r.requested_plan, r.request_type, r.note, r.created_at, r.tenant_id,
                    t.name AS tenant_name, t.owner_email,
                    (SELECT u.username FROM users u WHERE u.tenant_id = r.tenant_id ORDER BY u.created_at LIMIT 1) AS owner_username,
                    (SELECT u.email FROM users u WHERE u.tenant_id = r.tenant_id ORDER BY u.created_at LIMIT 1) AS owner_user_email
             FROM upgrade_requests r LEFT JOIN tenants t ON t.id = r.tenant_id
             ORDER BY r.created_at DESC${excludeActive ? '' : ' LIMIT 5'}`,
          )
          .all() as Array<Record<string, any>>;
        recentRequests = requestRows
          .filter((r) => {
            if (!excludeActive) return true;
            if (r.tenant_id && excludedTenantIds.has(String(r.tenant_id))) return false;
            return !matchesExcludeEmail(r.owner_email || r.owner_user_email || '', excludeRules);
          })
          .slice(0, 5)
          .map((r) => ({
            id: r.id,
            name: String(r.tenant_name || r.owner_username || ''),
            email: String(r.owner_email || r.owner_user_email || ''),
            type: String(r.request_type || r.requested_plan || ''),
            date: String(r.created_at || ''),
            detail: String(r.note || r.requested_plan || ''),
          }));
      } catch {
        pendingRequests = 0;
        recentRequests = [];
      }

      let unreadMessages = 0;
      let recentMessages = empty.recentMessages;
      try {
        unreadMessages = count("SELECT COUNT(*) AS c FROM contact_messages WHERE status = 'new'");
        const messageRows = hubDb
          .prepare(
            `SELECT id, name, email, subject, message, status, created_at FROM contact_messages ORDER BY created_at DESC${excludeActive ? '' : ' LIMIT 5'}`,
          )
          .all() as Array<Record<string, any>>;
        recentMessages = messageRows
          .filter((m) => !excludeActive || !matchesExcludeEmail(m.email, excludeRules))
          .slice(0, 5)
          .map((m) => ({
            id: m.id,
            name: String(m.name || ''),
            email: String(m.email || ''),
            subject: String(m.subject || ''),
            message: String(m.message || '').slice(0, 180),
            read: m.status !== 'new',
            date: String(m.created_at || ''),
          }));
      } catch {
        unreadMessages = 0;
        recentMessages = [];
      }

      const userRows = hubDb
        .prepare(
          `SELECT t.id, t.name, t.owner_email, t.created_at,
                  (SELECT u.email FROM users u WHERE u.tenant_id = t.id ORDER BY u.created_at LIMIT 1) AS owner_user_email
           FROM tenants t WHERE t.id != 'platform' ORDER BY t.created_at DESC${excludeActive ? '' : ' LIMIT 5'}`,
        )
        .all() as Array<Record<string, any>>;
      const recentUsers = userRows
        .filter((u) => {
          if (!excludeActive) return true;
          if (excludedTenantIds.has(String(u.id))) return false;
          return !matchesExcludeEmail(u.owner_email || u.owner_user_email || '', excludeRules);
        })
        .slice(0, 5)
        .map((u) => ({
          name: String(u.name || ''),
          email: String(u.owner_email || u.owner_user_email || ''),
          status: licenseStatus(String(u.id)).state,
          date: String(u.created_at || ''),
        }));

      const trendCounts = new Map<string, number>();
      const createdRows = hubDb
        .prepare("SELECT id, created_at FROM tenants WHERE id != 'platform' AND created_at >= ?")
        .all(new Date(Date.now() - 8 * 86400000).toISOString()) as Array<{ id: string; created_at: string }>;
      for (const row of createdRows) {
        if (excludeActive && excludedTenantIds.has(String(row.id))) continue;
        const d = istanbulDate(row.created_at);
        trendCounts.set(d, (trendCounts.get(d) || 0) + 1);
      }
      const dailyTrend = trendDates.map((date) => ({ date, count: trendCounts.get(date) || 0 }));

      res.json({
        project: 'dugun',
        status: 'online',
        totalUsers,
        activeLicenses,
        trialUsers,
        newUsers7d,
        excludedUsers,
        pendingRequests,
        unreadMessages,
        recentUsers,
        recentRequests,
        recentMessages,
        dailyTrend,
      });
    } catch (error) {
      console.error('[hub/stats] degraded:', error instanceof Error ? error.message : String(error));
      res.json({ ...empty, dailyTrend: [] });
    }
  });

  app.get('/api/unsubscribe', (req, res) => {
    const token = String(req.query.token || '');
    let ok = false;
    if (/^[a-f0-9]{32}$/.test(token)) {
      const now = nowIso();
      const u = db.prepare('UPDATE users SET consent_marketing = 0, unsubscribed_at = ? WHERE unsubscribe_token = ?').run(now, token);
      const c = db.prepare('UPDATE contact_messages SET consent_marketing = 0, unsubscribed_at = ? WHERE unsubscribe_token = ?').run(now, token);
      ok = u.changes > 0 || c.changes > 0;
      if (ok) audit(null, 'anon', 'consent.unsubscribe', 'Pazarlama izni kaldırıldı', clientIp(req));
    }
    const title = ok ? 'İzniniz kaldırıldı' : 'Bağlantı geçersiz';
    const message = ok
      ? 'Pazarlama amaçlı e-posta ve SMS gönderimlerinden çıkarıldınız. Teşekkür ederiz.'
      : 'Bu çıkış bağlantısı geçersiz veya daha önce kullanılmış.';
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.status(ok ? 200 : 404).send(
      `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;background:#f4f7fb;color:#0a1628;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0"><div style="background:#fff;border-radius:16px;padding:32px;max-width:420px;text-align:center"><h1 style="font-size:20px;margin:0 0 12px">${title}</h1><p style="font-size:14px;line-height:1.6;margin:0">${message}</p></div></body></html>`
    );
  });

  // ---------------- PUBLIC ----------------

  app.get('/api/public/site', (_req, res) => {
    const s = getSiteSettings();
    let prices: Record<string, string> = {};
    try { prices = JSON.parse(s.plan_prices || '{}'); } catch { prices = {}; }
    res.json({
      brand_name: s.brand_name,
      whatsapp_number: s.whatsapp_number,
      support_email: s.support_email,
      about_text: s.about_text,
      contact_text: s.contact_text,
      plan_prices: prices,
      kvkk_text: s.kvkk_text,
      cookie_policy_text: s.cookie_policy_text,
      privacy_policy_text: s.privacy_policy_text,
      terms_text: s.terms_text,
    });
  });

  app.get('/api/public/themes', (_req, res) => res.json(THEME_META));

  app.get('/api/public/intros', (req, res) => {
    const includeAll = req.query.all === '1';
    const where = includeAll ? '1=1' : 'v.is_active = 1 AND v.show_on_homepage = 1';
    const categories = db
      .prepare('SELECT id, slug, name, description, sort_order FROM IntroCategories WHERE is_active = 1 ORDER BY sort_order ASC, name ASC')
      .all();
    const videos = db
      .prepare(
        `SELECT v.id, v.slug, v.title, v.description, v.video_url, v.poster_url, v.tone, v.duration_seconds,
                v.sort_order, v.is_active, v.show_on_homepage, v.category_id, c.slug AS category_slug, c.name AS category_name
         FROM IntroVideos v LEFT JOIN IntroCategories c ON c.id = v.category_id
         WHERE ${where}
         ORDER BY v.sort_order ASC, v.created_at ASC`,
      )
      .all();
    res.json({ categories, videos });
  });

  app.get('/api/public/invitation/:slug', (req, res) => {
    const payload = publicEventPayload(clean(req.params.slug, 80));
    if (!payload) return fail(res, 404, 'Davetiye bulunamadı.');
    getDb().prepare('UPDATE events SET view_count = view_count + 1 WHERE id = ?').run(payload.event.id);
    res.json(payload);
  });

  app.post('/api/public/rsvp/:slug', async (req, res) => {
    if (!rateLimit(`rsvp:${clientIp(req)}`, 12, 10 * 60 * 1000)) {
      return fail(res, 429, 'Çok fazla deneme. Lütfen birkaç dakika sonra tekrar deneyin.');
    }
    const event = getDb().prepare('SELECT id, tenant_id FROM events WHERE slug = ? AND is_published = 1').get(clean(req.params.slug, 80)) as
      | { id: string; tenant_id: string }
      | undefined;
    if (!event) return fail(res, 404, 'Davetiye bulunamadı.');

    if (!(await checkCaptcha(req))) return fail(res, 400, 'Güvenlik doğrulaması hatalı.');
    if (req.body?.kvkk !== true && req.body?.kvkk !== 'true') {
      return fail(res, 400, 'KVKK Aydınlatma Metni okundu bilgisinin onaylanması gereklidir.');
    }

    const name = clean(req.body?.name, 120);
    const status = ['yes', 'no', 'maybe'].includes(req.body?.status) ? req.body.status : 'yes';
    const adults = Math.max(0, Math.min(20, Number(req.body?.adults) || 0));
    const children = Math.max(0, Math.min(20, Number(req.body?.children) || 0));
    const note = clean(req.body?.note, 600);
    const phone = clean(req.body?.phone, 40);
    if (!name) return fail(res, 400, 'Adınızı yazın.');

    const limit = rsvpLimit(event.tenant_id);
    if (limit !== null && rsvpUsage(event.tenant_id) >= limit) {
      return fail(res, 403, 'Bu davetiyenin katılım kaydı sınırı doldu. Lütfen ev sahibiyle iletişime geçin.', 'RSVP_LIMIT');
    }

    getDb()
      .prepare(
        'INSERT INTO guests (id,tenant_id,event_id,name,phone,status,adults,children,note,created_at,responded_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)',
      )
      .run(uuid(), event.tenant_id, event.id, name, phone, status, adults, children, note, nowIso(), nowIso());
    audit(event.tenant_id, 'guest', 'rsvp.create', `${name} → ${status}`, clientIp(req));
    res.json({ success: true });
  });

  app.get('/api/public/invitation/:slug/memory-feed', (req, res) => {
    const event = getDb().prepare('SELECT id FROM events WHERE slug = ?').get(clean(req.params.slug, 80)) as
      | { id: string }
      | undefined;
    if (!event) return fail(res, 404, 'Davetiye bulunamadı.');
    res.json(
      getDb()
        .prepare("SELECT id, guest_name, type, url, message, created_at FROM memories WHERE event_id = ? AND status='approved' ORDER BY created_at DESC LIMIT 60")
        .all(event.id),
    );
  });

  const contactHandler = async (req: Request, res: Response) => {
    const ip = clientIp(req);
    if (!rateLimit(`contact:${ip}`, 5, 10 * 60 * 1000)) {
      return fail(res, 429, 'Çok fazla mesaj gönderdiniz. Lütfen birkaç dakika sonra tekrar deneyin.');
    }
    // Honeypot: bots that fill the hidden field get a harmless success, nothing is stored.
    if (clean(req.body?.website, 100)) {
      return res.json({ success: true, mailed: false, message: 'Mesajınız bize ulaştı.' });
    }
    if (!(await checkCaptcha(req))) {
      return fail(res, 400, 'Güvenlik doğrulaması hatalı veya süresi doldu. Lütfen kodu yenileyip tekrar deneyin.');
    }
    if (req.body?.kvkk !== true) {
      return fail(res, 400, 'KVKK Aydınlatma Metni\'ni okuduğunuzu bildirmeniz gereklidir.');
    }

    const name = plainText(req.body?.name, 120);
    const email = plainText(req.body?.email, 160).toLowerCase();
    const phone = plainText(req.body?.phone, 40);
    const subjectKey = req.body?.subject ? String(req.body.subject) : 'genel-bilgi';
    const subjectLabel = CONTACT_SUBJECTS[subjectKey];
    const message = plainText(req.body?.message, 4000, true);

    if (name.length < 2) return fail(res, 400, 'Lütfen adınızı ve soyadınızı yazın.');
    if (!EMAIL_RE.test(email) || email.length > 160) return fail(res, 400, 'Geçerli bir e-posta adresi girin.');
    if (phone && (!/^[0-9+()\s.-]{7,25}$/.test(phone) || phone.replace(/\D/g, '').length < 7)) {
      return fail(res, 400, 'Telefon numarasını kontrol edin.');
    }
    if (!subjectLabel) return fail(res, 400, 'Lütfen bir konu seçin.');
    if (message.length < 10) return fail(res, 400, 'Lütfen mesajınızı en az 10 karakter yazın.');

    const db = getDb();
    const id = uuid();
    const now = nowIso();
    const settings = getSiteSettings();
    const recipient = EMAIL_RE.test(settings.support_email || '') ? settings.support_email : 'info@polimersoft.com';
    const marketing = req.body?.marketing === true;

    try {
      db.prepare(
        `INSERT INTO contact_messages
          (id,name,email,phone,subject,message,status,ip,mail_status,user_agent,created_at,consent_marketing,consent_at,consent_source,consent_ip,unsubscribe_token)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      ).run(
        id, name, email, phone, subjectKey, message, 'new', ip, 'pending',
        clean(req.headers['user-agent'], 300), now, marketing ? 1 : 0, now, 'website_contact_form', ip,
        crypto.randomBytes(16).toString('hex'),
      );
    } catch (error) {
      console.error('[contact] db save failed', error);
      return fail(res, 500, 'Mesajınız şu anda kaydedilemedi. Lütfen biraz sonra tekrar deneyin veya info@polimersoft.com adresine yazın.');
    }

    const dateLabel = new Date(now).toLocaleString('tr-TR', { timeZone: 'Europe/Istanbul' });
    const subjectLine = `[İletişim] ${subjectLabel} — ${name}`;
    const textLines = [
      `Ad Soyad: ${name}`,
      `E-posta: ${email}`,
      `Telefon: ${phone || '—'}`,
      `Konu: ${subjectLabel}`,
      '',
      'Mesaj:',
      message,
      '',
      `Tarih: ${dateLabel}`,
      `IP: ${ip}`,
    ];
    const safe = {
      name: escapeHtml(name),
      email: escapeHtml(email),
      phone: escapeHtml(phone || '—'),
      subject: escapeHtml(subjectLabel),
      message: escapeHtml(message).replace(/\n/g, '<br>'),
      date: escapeHtml(dateLabel),
      ip: escapeHtml(ip),
    };
    const html = mailShell(
      escapeHtml(subjectLine),
      `<table cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:18px">
        <tr><td style="padding:4px 0;color:#8a7a6b;width:96px;vertical-align:top">Ad Soyad</td><td style="padding:4px 0;font-weight:600;color:#221c17">${safe.name}</td></tr>
        <tr><td style="padding:4px 0;color:#8a7a6b;vertical-align:top">E-posta</td><td style="padding:4px 0"><a href="mailto:${safe.email}" style="color:#8a6a3d">${safe.email}</a></td></tr>
        <tr><td style="padding:4px 0;color:#8a7a6b;vertical-align:top">Telefon</td><td style="padding:4px 0">${safe.phone}</td></tr>
        <tr><td style="padding:4px 0;color:#8a7a6b;vertical-align:top">Konu</td><td style="padding:4px 0">${safe.subject}</td></tr>
      </table>
      <div style="border-left:3px solid #c2a173;padding:2px 0 2px 14px;font-size:15px;line-height:1.7;color:#2f2620">${safe.message}</div>
      <p style="margin:22px 0 0;font-size:12px;color:#a89a8b">${safe.date} · IP: ${safe.ip}</p>`,
    );

    let mail;
    try {
      mail = await sendMail(recipient, subjectLine, textLines.join('\n'), html, { replyTo: email });
    } catch (error) {
      mail = { success: false, detail: error instanceof Error ? error.message : String(error) };
    }

    try {
      db.prepare('UPDATE contact_messages SET mail_status = ?, mail_error = ? WHERE id = ?')
        .run(mail.success ? 'sent' : 'failed', mail.success ? null : mail.detail.slice(0, 400), id);
    } catch (error) {
      console.error('[contact] mail status update failed', error);
    }

    if (mail.success) {
      return res.json({
        success: true,
        mailed: true,
        message: 'Mesajınız kaydedildi ve ekibimize iletildi. Genellikle aynı iş günü içinde dönüş yapıyoruz.',
      });
    }
    console.error('[contact] mail delivery failed:', mail.detail);
    return res.json({
      success: true,
      mailed: false,
      message: 'Mesajınız kaydedildi; e-posta bildirimi şu anda iletilemedi. Ekibimiz mesajınızı panelden görecek ve en kısa sürede dönecek.',
    });
  };

  app.post('/api/contact', contactHandler);
  // Legacy path kept for older clients; behaves exactly like /api/contact.
  app.post('/api/public/contact', contactHandler);

  app.post('/api/public/order', (req, res) => {
    if (!rateLimit(`order:${clientIp(req)}`, 6, 10 * 60 * 1000)) return fail(res, 429, 'Çok fazla istek.');
    const name = clean(req.body?.customer_name, 120);
    const phone = clean(req.body?.phone, 40);
    if (!name || !phone) return fail(res, 400, 'Ad ve telefon gerekli.');
    getDb()
      .prepare('INSERT INTO orders (id,customer_name,phone,package_id,note,status,created_at) VALUES (?,?,?,?,?,?,?)')
      .run(uuid(), name, phone, clean(req.body?.package_id, 40), clean(req.body?.note, 600), 'new', nowIso());
    res.json({ success: true });
  });

  // ---------------- AUTH ----------------

  app.get('/api/auth/captcha', (_req, res) => res.json(createCaptcha()));

  app.get('/api/captcha-config', (_req, res) =>
    res.json({
      enabled: turnstileConfigured(),
      provider: turnstileConfigured() ? 'turnstile' : 'svg',
      siteKey: turnstileConfigured() ? turnstileSiteKey() : null,
    }),
  );

  // ---------- Google OAuth (giriş + kayıt) ----------

  app.get('/api/auth/google', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const cfg = googleConfig();
    if (!cfg) return res.redirect(302, '/login?oauth_error=disabled');
    if (!rateLimit(`google-start:${clientIp(req)}`, 20, 10 * 60 * 1000)) {
      return res.redirect(302, '/login?oauth_error=rate');
    }
    const state = createOAuthState();
    res.cookie(GOOGLE_STATE_COOKIE, state, {
      httpOnly: true,
      secure: isSecureRequest(req),
      sameSite: 'lax',
      maxAge: 10 * 60 * 1000,
      path: '/',
    });
    return res.redirect(
      302,
      buildGoogleAuthUrl({ clientId: cfg.clientId, redirectUri: googleRedirectUri(req), state }),
    );
  });

  app.get('/api/auth/google/callback', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const clearState = () => res.clearCookie(GOOGLE_STATE_COOKIE, { path: '/' });
    const reject = (code: string) => {
      clearState();
      return res.redirect(302, `/login?oauth_error=${encodeURIComponent(code)}`);
    };

    if (!rateLimit(`google-cb:${clientIp(req)}`, 30, 10 * 60 * 1000)) return reject('rate');
    const cfg = googleConfig();
    if (!cfg) return reject('disabled');

    const stateCookie = readCookie(req, GOOGLE_STATE_COOKIE);
    const stateQuery = typeof req.query.state === 'string' ? req.query.state : undefined;
    clearState();
    if (req.query.error) return res.redirect(302, '/login?oauth_error=denied');
    if (!oauthStateMatches(stateCookie, stateQuery)) return res.redirect(302, '/login?oauth_error=state');

    const code = typeof req.query.code === 'string' ? req.query.code : '';
    if (!code) return res.redirect(302, '/login?oauth_error=token');

    const result = await exchangeGoogleCode({
      code,
      clientId: cfg.clientId,
      clientSecret: cfg.clientSecret,
      redirectUri: googleRedirectUri(req),
    });
    if (!result.ok || !result.profile) return res.redirect(302, `/login?oauth_error=${result.error || 'token'}`);
    const profile = result.profile;

    type OAuthUserRow = {
      id: string;
      tenant_id: string;
      username: string;
      role: SessionPayload['role'];
      is_active: number;
      must_change_password?: number;
      session_version?: number;
    };

    let existing = db.prepare('SELECT * FROM users WHERE google_id = ?').get(profile.sub) as OAuthUserRow | undefined;
    if (!existing) {
      existing = db
        .prepare('SELECT * FROM users WHERE lower(email) = ? ORDER BY created_at ASC LIMIT 1')
        .get(profile.email) as OAuthUserRow | undefined;
    }

    if (existing) {
      if (!existing.is_active) return res.redirect(302, '/login?oauth_error=inactive');
      db.prepare(
        "UPDATE users SET google_id = CASE WHEN google_id IS NULL OR google_id = '' THEN ? ELSE google_id END, email_verified = 1 WHERE id = ?",
      ).run(profile.sub, existing.id);
      if (existing.role !== 'super_admin') {
        const status = licenseStatus(existing.tenant_id);
        if (status.state === 'expired' || status.state === 'none') {
          return res.redirect(302, '/login?oauth_error=license');
        }
      }
      setSessionCookie(req, res, {
        userId: existing.id,
        tenantId: existing.tenant_id,
        role: existing.role,
        sv: existing.session_version ?? 0,
      });
      audit(existing.tenant_id, existing.id, 'auth.google.ok', `Google ile giriş: ${existing.username}`, clientIp(req));
      return res.redirect(302, existing.role === 'super_admin' ? '/super-admin' : '/panel');
    }

    const localPart = profile.email.split('@')[0] || 'user';
    const displayName = profile.name || localPart;
    const username = uniqueUsername(localPart, (candidate) =>
      Boolean(db.prepare('SELECT 1 FROM users WHERE lower(username) = ?').get(candidate)),
    );
    const tenantId = uuid();
    const userId = uuid();
    const now = nowIso();
    const trialEnd = new Date(Date.now() + PLANS.trial.days * 86400000).toISOString();
    const passwordHash = unusablePasswordHash();

    try {
      db.transaction(() => {
        db.prepare('INSERT INTO tenants (id,name,kind,owner_email,created_at) VALUES (?,?,?,?,?)').run(
          tenantId, displayName, 'couple', profile.email, now,
        );
        db.prepare(
          'INSERT INTO users (id,tenant_id,username,password,email,email_verified,role,is_active,created_at,consent_marketing,consent_at,consent_source,consent_ip,unsubscribe_token,google_id) VALUES (?,?,?,?,?,1,?,1,?,?,?,?,?,?,?)',
        ).run(userId, tenantId, username, passwordHash, profile.email, 'owner', now, 0, nowIso(), 'google_oauth', clientIp(req), crypto.randomBytes(16).toString('hex'), profile.sub);
        db.prepare('INSERT INTO licenses (id,tenant_id,plan,status,start_date,end_date,created_at) VALUES (?,?,?,?,?,?,?)').run(
          uuid(), tenantId, 'trial', 'active', now, trialEnd, now,
        );
      })();
    } catch (error) {
      console.error('[Google OAuth] kayıt oluşturulamadı:', error instanceof Error ? error.message : 'bilinmeyen hata');
      return res.redirect(302, '/login?oauth_error=signup');
    }

    setSessionCookie(req, res, { userId, tenantId, role: 'owner', sv: 0 });
    audit(tenantId, userId, 'auth.google.signup', `Google ile kayıt: ${username}`, clientIp(req));
    return res.redirect(302, '/panel');
  });

  app.post('/api/auth/register', async (req, res) => {
    if (!rateLimit(`register:${clientIp(req)}`, 8, 15 * 60 * 1000)) return fail(res, 429, 'Çok fazla kayıt denemesi.');
    if (!(await checkCaptcha(req))) return fail(res, 400, 'Güvenlik doğrulaması hatalı.');

    const username = clean(req.body?.username, 60).toLowerCase();
    const email = clean(req.body?.email, 160).toLowerCase();
    const password = String(req.body?.password || '');
    const name = clean(req.body?.name, 120);
    const kind = req.body?.kind === 'agency' ? 'agency' : 'couple';

    if (username.length < 3) return fail(res, 400, 'Kullanıcı adı en az 3 karakter olmalı.');
    if (password.length < 8) return fail(res, 400, 'Şifre en az 8 karakter olmalı.');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return fail(res, 400, 'Geçerli bir e-posta girin.');
    if (req.body?.kvkk !== true) return fail(res, 400, 'KVKK Aydınlatma Metni\'ni okuduğunuzu bildirmeniz gereklidir.');
    const marketing = req.body?.marketing === true;
    if (db.prepare('SELECT 1 FROM users WHERE username = ?').get(username)) return fail(res, 400, 'Bu kullanıcı adı alınmış.');

    const tenantId = uuid();
    const userId = uuid();
    const now = nowIso();
    const trialEnd = new Date(Date.now() + PLANS.trial.days * 86400000).toISOString();

    db.transaction(() => {
      db.prepare('INSERT INTO tenants (id,name,kind,owner_email,created_at) VALUES (?,?,?,?,?)').run(
        tenantId, name || `${username} etkinliği`, kind, email, now,
      );
      db.prepare(
        'INSERT INTO users (id,tenant_id,username,password,email,email_verified,role,is_active,created_at,consent_marketing,consent_at,consent_source,consent_ip,unsubscribe_token) VALUES (?,?,?,?,?,0,?,1,?,?,?,?,?,?)',
      ).run(userId, tenantId, username, bcrypt.hashSync(password, 10), email, 'owner', now, marketing ? 1 : 0, nowIso(), 'website_register', clientIp(req), crypto.randomBytes(16).toString('hex'));
      db.prepare('INSERT INTO licenses (id,tenant_id,plan,status,start_date,end_date,created_at) VALUES (?,?,?,?,?,?,?)').run(
        uuid(), tenantId, 'trial', 'active', now, trialEnd, now,
      );
    })();

    const otp = issueOtp(userId, email);
    if (otp.autoVerified) {
      setSessionCookie(req, res, { userId, tenantId, role: 'owner', sv: 0 });
      return res.json({ verified: true });
    }
    res.json({ pending: true, email, devCode: otp.devCode });
  });

  app.post('/api/auth/verify', (req, res) => {
    if (!rateLimit(`verify:${clientIp(req)}`, 15, 10 * 60 * 1000)) return fail(res, 429, 'Çok fazla deneme.');
    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(clean(req.body?.username, 60).toLowerCase()) as
      | { id: string; tenant_id: string; role: SessionPayload['role']; session_version: number }
      | undefined;
    if (!user) return fail(res, 400, 'Kullanıcı bulunamadı.');

    const otp = db.prepare('SELECT * FROM otp_codes WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(user.id) as
      | { id: string; code_hash: string; expires_at: string; attempts: number }
      | undefined;
    if (!otp) return fail(res, 400, 'Doğrulama kodu yok. Tekrar gönderin.');
    if (otp.attempts >= 5) {
      db.prepare('DELETE FROM otp_codes WHERE id = ?').run(otp.id);
      return fail(res, 400, 'Çok fazla yanlış deneme. Yeni kod isteyin.');
    }
    if (new Date(otp.expires_at).getTime() < Date.now()) return fail(res, 400, 'Kodun süresi doldu.');
    if (!bcrypt.compareSync(String(req.body?.code || ''), otp.code_hash)) {
      db.prepare('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?').run(otp.id);
      return fail(res, 400, 'Kod hatalı.');
    }
    db.prepare('DELETE FROM otp_codes WHERE id = ?').run(otp.id);
    db.prepare('UPDATE users SET email_verified = 1 WHERE id = ?').run(user.id);
    setSessionCookie(req, res, { userId: user.id, tenantId: user.tenant_id, role: user.role, sv: user.session_version ?? 0 });
    res.json({ success: true });
  });

  app.post('/api/auth/resend', (req, res) => {
    if (!rateLimit(`resend:${clientIp(req)}`, 4, 10 * 60 * 1000)) return fail(res, 429, 'Çok sık istediniz, biraz bekleyin.');
    const user = db.prepare('SELECT id, email, tenant_id, role, session_version FROM users WHERE username = ?').get(clean(req.body?.username, 60).toLowerCase()) as
      | { id: string; email: string | null; tenant_id: string; role: SessionPayload['role']; session_version: number }
      | undefined;
    if (!user) return fail(res, 400, 'Kullanıcı bulunamadı.');
    const otp = issueOtp(user.id, user.email);
    if (otp.autoVerified) {
      setSessionCookie(req, res, { userId: user.id, tenantId: user.tenant_id, role: user.role, sv: user.session_version ?? 0 });
      return res.json({ verified: true });
    }
    res.json({ success: true, devCode: otp.devCode });
  });

  // Polimersoft panelinden tek tıkla süper admin girişi (HMAC imzalı kısa ömürlü token)
  app.get('/api/sso/enter', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Referrer-Policy', 'no-referrer');
    try {
      const secret = process.env.SSO_SHARED_SECRET || '';
      const token = String(req.query.token || '');
      if (secret.length < 16 || !token) return res.status(404).send('SSO kapalı');
      const [payload, sig] = token.split('.');
      if (!payload || !sig) return res.status(400).send('Geçersiz token');
      const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
      const a = Buffer.from(sig);
      const b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return res.status(403).send('Geçersiz imza');
      const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { aud?: string; exp?: number };
      const now = Math.floor(Date.now() / 1000);
      if (data.aud !== 'dugun' || typeof data.exp !== 'number' || data.exp < now) return res.status(403).send('Token süresi dolmuş');
      const user = getDb().prepare("SELECT * FROM users WHERE role = 'super_admin' AND is_active = 1 LIMIT 1").get() as
        | { id: string; tenant_id: string; session_version: number }
        | undefined;
      if (!user) return res.status(404).send('Süper admin bulunamadı');
      setSessionCookie(req, res, { userId: user.id, tenantId: user.tenant_id, role: 'super_admin', sv: user.session_version ?? 0 });
      audit(user.tenant_id ?? null, user.id, 'auth.sso.ok', 'Polimersoft panelinden süper admin girişi', clientIp(req));
      return res.redirect(302, '/super-admin');
    } catch {
      return res.status(400).send('SSO hatası');
    }
  });

  app.post('/api/auth/login', async (req, res) => {
    if (!rateLimit(`login:${clientIp(req)}`, 12, 10 * 60 * 1000)) return fail(res, 429, 'Çok fazla giriş denemesi.');
    if (!(await checkCaptcha(req))) return fail(res, 400, 'Güvenlik doğrulaması hatalı.');

    const user = db.prepare('SELECT * FROM users WHERE username = ?').get(clean(req.body?.username, 60).toLowerCase()) as
      | { id: string; tenant_id: string; password: string; role: SessionPayload['role']; is_active: number; email_verified: number; must_change_password: number; session_version: number }
      | undefined;
    if (!user || !bcrypt.compareSync(String(req.body?.password || ''), user.password)) {
      audit(user?.tenant_id ?? null, user?.id ?? 'anon', 'auth.login.fail', `Başarısız giriş: ${clean(req.body?.username, 60)}`, clientIp(req));
      return fail(res, 401, 'Kullanıcı adı veya şifre hatalı.');
    }
    if (!user.is_active) return fail(res, 403, 'Hesabınız dondurulmuş.', 'ACCOUNT_DISABLED');
    if (user.role !== 'super_admin' && !user.email_verified) {
      return fail(res, 403, 'E-posta doğrulaması gerekiyor.', 'EMAIL_UNVERIFIED');
    }
    if (user.role !== 'super_admin') {
      const status = licenseStatus(user.tenant_id);
      if (status.state === 'expired' || status.state === 'none') {
        return fail(res, 403, 'Lisans süreniz doldu. Yenilemek için info@polimersoft.com ile iletişime geçin.', 'LICENSE_EXPIRED');
      }
    }
    setSessionCookie(req, res, { userId: user.id, tenantId: user.tenant_id, role: user.role, sv: user.session_version ?? 0 });
    audit(user.tenant_id, user.id, 'auth.login', 'giriş', clientIp(req));
    res.json({
      success: true,
      role: user.role,
      mustChangePassword: user.must_change_password === 1,
      impersonation: null,
    });
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearSessionCookie(res);
    res.json({ success: true });
  });

  app.post('/api/auth/change-password', requireAuth, (req, res) => {
    const { session } = req as Authed;
    if (!rateLimit(`change-password:${session.userId}`, 10, 10 * 60 * 1000)) {
      return fail(res, 429, 'Çok fazla deneme. Biraz bekleyin.');
    }
    const row = db
      .prepare('SELECT id, tenant_id, role, password, must_change_password, session_version FROM users WHERE id = ?')
      .get(session.userId) as
      | { id: string; tenant_id: string; role: SessionPayload['role']; password: string; must_change_password: number; session_version: number }
      | undefined;
    if (!row) return fail(res, 401, 'Oturum geçersiz.');

    const currentPassword = req.body?.currentPassword === undefined ? undefined : String(req.body.currentPassword);
    const newPassword = String(req.body?.newPassword ?? '');
    if (newPassword.length < 8) return fail(res, 400, 'Yeni şifre en az 8 karakter olmalı.');
    if (newPassword.length > 200) return fail(res, 400, 'Yeni şifre çok uzun.');
    if (row.must_change_password !== 1) {
      if (!currentPassword || !bcrypt.compareSync(currentPassword, row.password)) {
        return fail(res, 400, 'Mevcut şifre hatalı.');
      }
    }

    const newSv = (row.session_version ?? 0) + 1;
    db.prepare('UPDATE users SET password = ?, must_change_password = 0, session_version = ? WHERE id = ?').run(
      bcrypt.hashSync(newPassword, 10),
      newSv,
      row.id,
    );
    const next: SessionPayload = { userId: row.id, tenantId: row.tenant_id, role: row.role, sv: newSv };
    if (session.imp) next.imp = session.imp;
    setSessionCookie(req, res, next);
    audit(row.tenant_id, row.id, 'auth.password.change', 'şifre değiştirildi', clientIp(req));
    res.json({ success: true, mustChangePassword: false });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const user = db
      .prepare('SELECT id, username, email, role, tenant_id, created_at, must_change_password FROM users WHERE id = ?')
      .get(session.userId) as Record<string, unknown> | undefined;
    if (!user) return fail(res, 401, 'Oturum geçersiz.');
    const tenant = db.prepare('SELECT id, name, kind, white_label FROM tenants WHERE id = ?').get(session.tenantId);
    const status = licenseStatus(session.tenantId);
    const plan = tenantPlan(session.tenantId);
    const temp = getTempFullAccess(session.tenantId);
    let impersonation: { adminEmail: string; targetName: string; targetEmail: string | null; expiresAt: number } | null = null;
    if (session.imp) {
      impersonation = {
        adminEmail: session.imp.adminEmail,
        targetName: String(user.username || ''),
        targetEmail: (user.email as string | null) ?? null,
        expiresAt: session.imp.exp,
      };
    }
    res.json({
      user,
      tenant,
      license: status,
      plan,
      basePlan: tenantBasePlan(session.tenantId),
      temp_full_access_until: temp.active ? temp.until : null,
      features: planOf(session.tenantId).features,
      limits: limitsSummary(session.tenantId),
      themeCount: planOf(session.tenantId).themeCount,
      mustChangePassword: user.must_change_password === 1,
      impersonation,
    });
  });

  // ---------------- IMPERSONATION (stop) ----------------

  app.post('/api/impersonation/stop', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const imp = session.imp;
    if (!imp) return fail(res, 400, 'Aktif bir impersonation oturumu yok.');
    if (typeof imp.exp !== 'number' || imp.exp <= Date.now()) return fail(res, 401, 'Impersonation oturumunun süresi doldu.');

    const admin = db
      .prepare("SELECT id, tenant_id, username, email, role, is_active, session_version FROM users WHERE id = ?")
      .get(imp.adminId) as
      | { id: string; tenant_id: string; username: string; email: string | null; role: SessionPayload['role']; is_active: number; session_version: number }
      | undefined;
    if (!admin || admin.role !== 'super_admin' || !admin.is_active) {
      return fail(res, 401, 'Yönetici oturumu doğrulanamadı.');
    }

    setSessionCookie(req, res, {
      userId: admin.id,
      tenantId: admin.tenant_id,
      role: 'super_admin',
      sv: admin.session_version ?? 0,
    });
    adminAudit(
      { id: admin.id, email: admin.email || admin.username },
      session.userId,
      'impersonation.stop',
      { targetUserId: session.userId, tenantId: session.tenantId, expiresAt: imp.exp, ip: clientIp(req) },
    );
    res.json({ ok: true, redirect: '/super-admin' });
  });

  // ---------------- ACCOUNT (self-service termination) ----------------

  app.delete('/api/account', requireAuth, (req, res) => {
    const { session } = req as Authed;
    if (session.role !== 'owner') {
      return fail(res, 403, 'Hesabı yalnızca hesap sahibi sonlandırabilir.');
    }
    if (req.body?.confirm !== true) {
      return fail(res, 400, 'Silme işleminin geri alınamayacağını onaylamanız gerekiyor.');
    }
    if (session.tenantId === 'platform') {
      return fail(res, 400, 'Platform hesabı silinemez.');
    }
    const tenant = db.prepare('SELECT id FROM tenants WHERE id = ?').get(session.tenantId) as { id: string } | undefined;
    if (!tenant) return fail(res, 404, 'Hesap bulunamadı.');

    purgeTenantData(session.tenantId);
    audit(null, 'owner', 'account.delete', `Hesap kalıcı olarak silindi (tenant: ${session.tenantId})`, clientIp(req));
    clearSessionCookie(res);
    res.json({ success: true });
  });

  // ---------------- EVENTS ----------------

  app.get('/api/events', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const rows = db
      .prepare(
        `SELECT e.*, (SELECT COUNT(*) FROM guests g WHERE g.event_id = e.id) AS rsvp_count,
                (SELECT COALESCE(SUM(CASE WHEN g.status='yes' THEN g.adults+g.children ELSE 0 END),0) FROM guests g WHERE g.event_id = e.id) AS attending,
                (SELECT COUNT(*) FROM memories m WHERE m.event_id = e.id AND m.status='pending') AS pending_memories
         FROM events e WHERE e.tenant_id = ? AND e.is_archived = 0 ORDER BY e.created_at DESC`,
      )
      .all(session.tenantId) as Record<string, unknown>[];
    res.json(rows.map((r) => ({ ...r, gallery: safeJson(r.gallery_images, []), timeline: safeJson(r.timeline, []) })));
  });

  app.post('/api/events', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const limit = eventLimit(session.tenantId);
    if (limit !== null && eventUsage(session.tenantId) >= limit) {
      return fail(res, 403, `Paketinizde en fazla ${limit} aktif davetiye oluşturabilirsiniz.`, 'EVENT_LIMIT');
    }
    const b = req.body || {};
    const bride = clean(b.bride_name, 60);
    const groom = clean(b.groom_name, 60);
    if (!bride || !groom) return fail(res, 400, 'İsimler zorunlu.');

    const base = slugify(`${bride}-${groom}`) || 'davetiye';
    let slug = base;
    let i = 1;
    while (db.prepare('SELECT 1 FROM events WHERE slug = ?').get(slug)) slug = `${base}-${++i}`;

    const id = uuid();
    db.prepare(
      `INSERT INTO events (id,tenant_id,slug,type,title,bride_name,groom_name,bride_parents,groom_parents,event_at,venue_name,venue_address,map_url,kina_at,kina_venue,theme,palette,font_pair,intro_video,hero_photo,audio_url,invitation_text,show_countdown,show_gift,iban,iban_holder,allow_memory_wall,is_published,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`,
    ).run(
      id, session.tenantId, slug, clean(b.type, 20) || 'dugun', clean(b.title, 120), bride, groom,
      clean(b.bride_parents, 160), clean(b.groom_parents, 160), clean(b.event_at, 40), clean(b.venue_name, 180),
      clean(b.venue_address, 300), clean(b.map_url, 500), clean(b.kina_at, 40), clean(b.kina_venue, 180),
      clean(b.theme, 40) || 'klasik', clean(b.palette, 200), clean(b.font_pair, 60),
      clean(b.intro_video, 80) || null, clean(b.hero_photo, 500),
      clean(b.audio_url, 500), clean(b.invitation_text, 1200), b.show_countdown === false ? 0 : 1,
      featureOn(session.tenantId, 'giftBox') && b.show_gift ? 1 : 0, clean(b.iban, 60), clean(b.iban_holder, 120),
      featureOn(session.tenantId, 'memoryWall') && b.allow_memory_wall !== false ? 1 : 0, nowIso(),
    );
    audit(session.tenantId, session.userId, 'event.create', slug, clientIp(req));
    res.json({ success: true, id, slug });
  });

  app.put('/api/events/:id', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const existing = db.prepare('SELECT id FROM events WHERE id = ? AND tenant_id = ?').get(req.params.id, session.tenantId);
    if (!existing) return fail(res, 404, 'Davetiye bulunamadı.');

    const b = req.body || {};
    const fields: Record<string, unknown> = {};
    const map: Record<string, string> = {
      type: 'type', title: 'title', bride_name: 'bride_name', groom_name: 'groom_name',
      bride_parents: 'bride_parents', groom_parents: 'groom_parents', event_at: 'event_at',
      venue_name: 'venue_name', venue_address: 'venue_address', map_url: 'map_url', kina_at: 'kina_at',
      kina_venue: 'kina_venue', theme: 'theme', palette: 'palette', font_pair: 'font_pair',
      intro_video: 'intro_video', hero_photo: 'hero_photo', audio_url: 'audio_url', story: 'story', invitation_text: 'invitation_text',
      iban: 'iban', iban_holder: 'iban_holder',
    };
    for (const [k, col] of Object.entries(map)) {
      if (b[k] !== undefined) fields[col] = typeof b[k] === 'string' ? clean(b[k], k === 'story' ? 4000 : 1200) : b[k];
    }
    if (b.gallery !== undefined) fields.gallery_images = JSON.stringify(b.gallery).slice(0, 20000);
    if (b.timeline !== undefined) fields.timeline = JSON.stringify(b.timeline).slice(0, 20000);
    if (b.show_countdown !== undefined) fields.show_countdown = b.show_countdown ? 1 : 0;
    if (b.show_gift !== undefined) fields.show_gift = b.show_gift && featureOn(session.tenantId, 'giftBox') ? 1 : 0;
    if (b.allow_memory_wall !== undefined) {
      fields.allow_memory_wall = b.allow_memory_wall && featureOn(session.tenantId, 'memoryWall') ? 1 : 0;
    }
    if (b.memory_approved !== undefined) fields.memory_approved = b.memory_approved ? 1 : 0;
    if (b.is_published !== undefined) fields.is_published = b.is_published ? 1 : 0;
    if (b.is_archived !== undefined) fields.is_archived = b.is_archived ? 1 : 0;

    const keys = Object.keys(fields);
    if (!keys.length) return res.json({ success: true });
    db.prepare(`UPDATE events SET ${keys.map((k) => `${k} = ?`).join(', ')} WHERE id = ? AND tenant_id = ?`)
      .run(...keys.map((k) => fields[k]), req.params.id, session.tenantId);
    res.json({ success: true });
  });

  app.delete('/api/events/:id', requireAuth, (req, res) => {
    const { session } = req as Authed;
    db.prepare('DELETE FROM events WHERE id = ? AND tenant_id = ?').run(req.params.id, session.tenantId);
    db.prepare('DELETE FROM guests WHERE event_id = ? AND tenant_id = ?').run(req.params.id, session.tenantId);
    db.prepare('DELETE FROM memories WHERE event_id = ? AND tenant_id = ?').run(req.params.id, session.tenantId);
    res.json({ success: true });
  });

  // ---------------- GUESTS / RSVP ----------------

  app.get('/api/events/:id/guests', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const owns = db.prepare('SELECT 1 FROM events WHERE id = ? AND tenant_id = ?').get(req.params.id, session.tenantId);
    if (!owns) return fail(res, 404, 'Davetiye bulunamadı.');
    res.json(db.prepare('SELECT * FROM guests WHERE event_id = ? AND tenant_id = ? ORDER BY created_at DESC').all(req.params.id, session.tenantId));
  });

  app.post('/api/events/:id/guests', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const owns = db.prepare('SELECT 1 FROM events WHERE id = ? AND tenant_id = ?').get(req.params.id, session.tenantId);
    if (!owns) return fail(res, 404, 'Davetiye bulunamadı.');
    const limit = rsvpLimit(session.tenantId);
    if (limit !== null && rsvpUsage(session.tenantId) >= limit) {
      return fail(res, 403, `Katılım kaydı sınırı (${limit}) doldu.`, 'RSVP_LIMIT');
    }
    const name = clean(req.body?.name, 120);
    if (!name) return fail(res, 400, 'İsim gerekli.');
    const id = uuid();
    const token = crypto.randomBytes(8).toString('hex');
    db.prepare('INSERT INTO guests (id,tenant_id,event_id,name,phone,email,status,table_no,token,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(id, session.tenantId, req.params.id, name, clean(req.body?.phone, 40), clean(req.body?.email, 160), 'invited', clean(req.body?.table_no, 20), token, nowIso());
    res.json({ success: true, id, token });
  });

  app.put('/api/guests/:id', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const b = req.body || {};
    db.prepare('UPDATE guests SET name = COALESCE(?, name), status = COALESCE(?, status), table_no = COALESCE(?, table_no), note = COALESCE(?, note) WHERE id = ? AND tenant_id = ?')
      .run(
        b.name !== undefined ? clean(b.name, 120) : null,
        ['invited', 'yes', 'no', 'maybe', 'pending'].includes(b.status) ? b.status : null,
        b.table_no !== undefined ? clean(b.table_no, 20) : null,
        b.note !== undefined ? clean(b.note, 600) : null,
        req.params.id, session.tenantId,
      );
    res.json({ success: true });
  });

  app.delete('/api/guests/:id', requireAuth, (req, res) => {
    const { session } = req as Authed;
    db.prepare('DELETE FROM guests WHERE id = ? AND tenant_id = ?').run(req.params.id, session.tenantId);
    res.json({ success: true });
  });

  app.get('/api/events/:id/guests.csv', requireAuth, (req, res) => {
    const { session } = req as Authed;
    if (!featureOn(session.tenantId, 'guestExport')) return fail(res, 403, 'Davetli listesi dışa aktarma paketinizde kapalı.', 'FEATURE_LOCKED');
    const rows = db.prepare('SELECT * FROM guests WHERE event_id = ? AND tenant_id = ? ORDER BY name').all(req.params.id, session.tenantId) as Record<string, unknown>[];
    const header = ['Ad Soyad', 'Telefon', 'Durum', 'Yetişkin', 'Çocuk', 'Masa', 'Not'];
    const lines = [header.join(',')];
    for (const g of rows) {
      lines.push(
        [g.name, g.phone, g.status, g.adults, g.children, g.table_no, g.note]
          .map((v) => `"${String(csvCell(v ?? '')).replace(/"/g, '""')}"`)
          .join(','),
      );
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="davetli-listesi.csv"');
    res.send('\ufeff' + lines.join('\n'));
  });

  app.get('/api/events/:id/seat-map', requireAuth, (req, res) => {
    const { session } = req as Authed;
    if (!featureOn(session.tenantId, 'seating')) return fail(res, 403, 'Masa planı paketinizde kapalı.', 'FEATURE_LOCKED');
    const tables = db.prepare('SELECT * FROM tables_plan WHERE event_id = ? AND tenant_id = ? ORDER BY name').all(req.params.id, session.tenantId);
    const guests = db.prepare("SELECT id, name, table_no, status, adults, children FROM guests WHERE event_id = ? AND tenant_id = ?").all(req.params.id, session.tenantId);
    res.json({ tables, guests });
  });

  app.post('/api/events/:id/tables', requireAuth, (req, res) => {
    const { session } = req as Authed;
    if (!featureOn(session.tenantId, 'seating')) return fail(res, 403, 'Masa planı paketinizde kapalı.', 'FEATURE_LOCKED');
    const name = clean(req.body?.name, 60);
    if (!name) return fail(res, 400, 'Masa adı gerekli.');
    db.prepare('INSERT INTO tables_plan (id,tenant_id,event_id,name,capacity,created_at) VALUES (?,?,?,?,?,?)')
      .run(uuid(), session.tenantId, req.params.id, name, Math.max(1, Number(req.body?.capacity) || 10), nowIso());
    res.json({ success: true });
  });

  app.delete('/api/tables/:id', requireAuth, (req, res) => {
    const { session } = req as Authed;
    db.prepare('DELETE FROM tables_plan WHERE id = ? AND tenant_id = ?').run(req.params.id, session.tenantId);
    res.json({ success: true });
  });

  // ---------------- MEMORY WALL ----------------

  app.get('/api/events/:id/memories', requireAuth, (req, res) => {
    const { session } = req as Authed;
    res.json(db.prepare('SELECT * FROM memories WHERE event_id = ? AND tenant_id = ? ORDER BY created_at DESC LIMIT 300').all(req.params.id, session.tenantId));
  });

  app.put('/api/memories/:id', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const status = ['approved', 'rejected', 'pending'].includes(req.body?.status) ? req.body.status : null;
    if (!status) return fail(res, 400, 'Geçersiz durum.');
    db.prepare('UPDATE memories SET status = ? WHERE id = ? AND tenant_id = ?').run(status, req.params.id, session.tenantId);
    res.json({ success: true });
  });

  app.delete('/api/memories/:id', requireAuth, (req, res) => {
    const { session } = req as Authed;
    db.prepare('DELETE FROM memories WHERE id = ? AND tenant_id = ?').run(req.params.id, session.tenantId);
    res.json({ success: true });
  });

  /** Guest upload endpoint (public, no login). File is handled by multer upstream. */
  app.post('/api/public/memory/:slug', (req, res) => {
    if (!rateLimit(`mem:${clientIp(req)}`, 30, 60 * 60 * 1000)) return fail(res, 429, 'Çok fazla yükleme.');
    const event = getDb().prepare('SELECT id, tenant_id, memory_approved, allow_memory_wall FROM events WHERE slug = ? AND is_published = 1').get(clean(req.params.slug, 80)) as
      | { id: string; tenant_id: string; memory_approved: number; allow_memory_wall: number }
      | undefined;
    if (!event) return fail(res, 404, 'Davetiye bulunamadı.');
    if (req.body?.kvkk !== true && req.body?.kvkk !== 'true') {
      return fail(res, 400, 'KVKK Aydınlatma Metni okundu bilgisinin onaylanması gereklidir.');
    }
    if (!event.allow_memory_wall) return fail(res, 403, 'Bu davetiyede anı duvarı kapalı.');
    if (!featureOn(event.tenant_id, 'memoryWall')) return fail(res, 403, 'Anı duvarı bu pakette kapalı.');

    const limit = mediaLimit(event.tenant_id);
    if (limit !== null && mediaUsage(event.tenant_id) >= limit) return fail(res, 403, 'Anı duvarı kapasitesi doldu.');

    const file = (req as Request & { file?: Express.Multer.File }).file;
    const message = clean(req.body?.message, 600);
    const guestName = clean(req.body?.guest_name, 80) || 'Misafir';

    if (!file && !message) return fail(res, 400, 'Fotoğraf veya mesaj ekleyin.');

    let type = 'text';
    let url = '';
    if (file) {
      if (!ALLOWED_IMAGE.includes(file.mimetype) && !ALLOWED_VIDEO.includes(file.mimetype)) {
        return fail(res, 400, 'Yalnızca JPG/PNG/WEBP/GIF görsel veya MP4/WEBM video yükleyebilirsiniz.');
      }
      type = ALLOWED_VIDEO.includes(file.mimetype) ? 'video' : 'image';
      url = `/media/${file.filename}`;
    }

    const status = event.memory_approved ? 'pending' : 'approved';
    getDb()
      .prepare('INSERT INTO memories (id,tenant_id,event_id,guest_name,type,url,message,status,ip,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)')
      .run(uuid(), event.tenant_id, event.id, guestName, type, url, message, status, clientIp(req), nowIso());
    res.json({ success: true, pending: status === 'pending' });
  });

  // ---------------- QR ----------------

  app.get('/api/events/:id/qr', requireAuth, async (req, res) => {
    const { session } = req as Authed;
    const event = db.prepare('SELECT slug FROM events WHERE id = ? AND tenant_id = ?').get(req.params.id, session.tenantId) as
      | { slug: string }
      | undefined;
    if (!event) return fail(res, 404, 'Davetiye bulunamadı.');
    const origin = `${req.protocol}://${req.get('host')}`;
    const target = `${origin}/d/${event.slug}?qr=wall`;
    const png = await QRCode.toDataURL(target, { width: 512, margin: 1, color: { dark: '#2f2620', light: '#ffffff' } });
    res.json({ target, dataUrl: png });
  });

  // ---------------- LICENSE / UPGRADE ----------------

  app.get('/api/license', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const temp = getTempFullAccess(session.tenantId);
    res.json({
      ...licenseStatus(session.tenantId),
      plan: tenantPlan(session.tenantId),
      basePlan: tenantBasePlan(session.tenantId),
      temp_full_access_until: temp.active ? temp.until : null,
      features: planOf(session.tenantId).features,
      limits: limitsSummary(session.tenantId),
      themeCount: planOf(session.tenantId).themeCount,
    });
  });

  app.get('/api/license/requests', requireAuth, (req, res) => {
    const { session } = req as Authed;
    res.json(db.prepare('SELECT * FROM upgrade_requests WHERE tenant_id = ? ORDER BY created_at DESC LIMIT 20').all(session.tenantId));
  });

  app.post('/api/license/request', requireAuth, (req, res) => {
    const { session } = req as Authed;
    if (session.role !== 'owner') {
      return fail(res, 403, 'Paket değişikliği talebini yalnızca hesap sahibi gönderebilir.');
    }
    if (!rateLimit(`upgrade:${session.tenantId}`, 5, 3600000)) return fail(res, 429, 'Çok fazla talep.');
    const plan = String(req.body?.plan || '') as PlanId;
    if (!PLANS[plan]) return fail(res, 400, 'Geçerli bir paket seçin.');
    if (plan === 'trial') return fail(res, 400, 'Deneme paketine geri dönülemez.');
    const note = clean(req.body?.note, 800);
    const currentPlan = tenantPlan(session.tenantId);
    const direction = planChangeType(currentPlan, plan);
    if (direction === 'same') return fail(res, 400, 'Zaten bu pakettesiniz.');
    const pending = db.prepare("SELECT id FROM upgrade_requests WHERE tenant_id = ? AND status='pending'").get(session.tenantId) as
      | { id: string }
      | undefined;
    if (pending) {
      db.prepare('UPDATE upgrade_requests SET requested_plan = ?, request_type = ?, note = ?, created_at = ? WHERE id = ?')
        .run(plan, direction, note, nowIso(), pending.id);
    } else {
      db.prepare('INSERT INTO upgrade_requests (id,tenant_id,requested_plan,request_type,note,status,created_at) VALUES (?,?,?,?,?,?,?)')
        .run(uuid(), session.tenantId, plan, direction, note, 'pending', nowIso());
    }
    res.json({ success: true, request_type: direction });
  });

  app.delete('/api/license/request', requireAuth, (req, res) => {
    const { session } = req as Authed;
    db.prepare("DELETE FROM upgrade_requests WHERE tenant_id = ? AND status='pending'").run(session.tenantId);
    res.json({ success: true });
  });

  app.put('/api/tenant', requireAuth, (req, res) => {
    const { session } = req as Authed;
    const b = req.body || {};
    db.prepare('UPDATE tenants SET name = COALESCE(?, name), phone = COALESCE(?, phone) WHERE id = ?')
      .run(b.name !== undefined ? clean(b.name, 120) : null, b.phone !== undefined ? clean(b.phone, 40) : null, session.tenantId);
    res.json({ success: true });
  });

  // ---------------- SUPER ADMIN ----------------

  app.get('/api/super/stats', requireSuper, (_req, res) => {
    const counts = (sql: string, ...args: unknown[]) => (db.prepare(sql).get(...args) as { c: number }).c;
    res.json({
      tenants: counts("SELECT COUNT(*) AS c FROM tenants WHERE id != 'platform'"),
      users: counts("SELECT COUNT(*) AS c FROM users WHERE role != 'super_admin'"),
      events: counts('SELECT COUNT(*) AS c FROM events'),
      rsvp: counts('SELECT COUNT(*) AS c FROM guests'),
      media: counts('SELECT COUNT(*) AS c FROM memories'),
      pendingRequests: counts("SELECT COUNT(*) AS c FROM upgrade_requests WHERE status='pending'"),
      orders: counts("SELECT COUNT(*) AS c FROM orders WHERE status='new'"),
      messages: counts("SELECT COUNT(*) AS c FROM contact_messages WHERE status='new'"),
    });
  });

  app.get('/api/super/tenants', requireSuper, (_req, res) => {
    res.json(
      db
        .prepare(
          `SELECT t.id, t.name, t.kind, t.owner_email, t.phone, t.extra_rsvp, t.white_label, t.created_at,
                  t.temp_full_access_until, t.temp_full_access_granted_by, t.temp_full_access_reason,
                  (SELECT u.username FROM users u WHERE u.tenant_id = t.id ORDER BY u.created_at LIMIT 1) AS owner_username,
                  (SELECT u.id FROM users u WHERE u.tenant_id = t.id AND u.role = 'owner' ORDER BY u.created_at LIMIT 1) AS owner_id,
                  (SELECT COUNT(*) FROM events e WHERE e.tenant_id = t.id) AS event_count,
                  (SELECT COUNT(*) FROM guests g WHERE g.tenant_id = t.id) AS rsvp_count,
                  (SELECT l.plan FROM licenses l WHERE l.tenant_id = t.id AND l.status='active' ORDER BY l.end_date DESC LIMIT 1) AS plan,
                  (SELECT l.end_date FROM licenses l WHERE l.tenant_id = t.id AND l.status='active' ORDER BY l.end_date DESC LIMIT 1) AS end_date
           FROM tenants t WHERE t.id != 'platform' ORDER BY t.created_at DESC`,
        )
        .all(),
    );
  });

  // ---- Support tools: password reset + impersonation ----

  app.post('/api/super/users/:id/reset-password', requireSuper, async (req, res) => {
    const { session } = req as Authed;
    const target = findTargetUser(String(req.params.id || ''));
    if (!target) return fail(res, 404, 'Hedef kullanıcı bulunamadı.');
    if (target.role === 'super_admin' || target.tenant_id === 'platform') {
      return fail(res, 403, 'Süper admin hesabı için şifre sıfırlama yapılamaz.');
    }

    const inputPassword = typeof req.body?.password === 'string' ? req.body.password : '';
    let password = inputPassword;
    let generated = false;
    if (!password.trim()) {
      password = generateStrongPassword(14);
      generated = true;
    } else if (password.length < 8) {
      return fail(res, 400, 'Şifre en az 8 karakter olmalı.');
    } else if (password.length > 200) {
      return fail(res, 400, 'Şifre çok uzun.');
    }

    const mustChange = req.body?.mustChangePassword === false ? 0 : 1;
    const newSv = (target.session_version ?? 0) + 1;
    db.prepare('UPDATE users SET password = ?, must_change_password = ?, session_version = ? WHERE id = ?').run(
      bcrypt.hashSync(password, 10),
      mustChange,
      newSv,
      target.id,
    );
    db.prepare('DELETE FROM otp_codes WHERE user_id = ?').run(target.id);

    const wantsEmail = req.body?.sendEmail === true;
    let emailSent: boolean | null = null;
    let emailDetail = '';
    if (wantsEmail) {
      if (!target.email) {
        emailSent = false;
        emailDetail = 'Kullanıcının e-posta adresi yok';
      } else {
        const loginUrl = 'https://dugun.polimersoft.com';
        const subject = 'Polimersoft Düğün şifreniz sıfırlandı';
        const text = [
          'Merhaba,',
          '',
          'Polimersoft Düğün hesabınızın şifresi sıfırlandı.',
          '',
          `Geçici şifreniz: ${password}`,
          '',
          'İlk girişte şifrenizi değiştirmeniz gerekiyor.',
          `Giriş: ${loginUrl}`,
          '',
          'Bu e-postayı gelen kutunuzda göremiyorsanız spam / gereksiz klasörünü kontrol etmeyi unutmayın.',
        ].join('\n');
        const html = mailShell(
          'Şifreniz sıfırlandı',
          `<p>Merhaba,</p>
           <p>Polimersoft Düğün hesabınızın şifresi sıfırlandı.</p>
           <p>Geçici şifreniz: <b style="font-family:monospace;font-size:16px;letter-spacing:.04em">${escapeHtml(password)}</b></p>
           <p>İlk girişte şifrenizi değiştirmeniz gerekiyor.</p>
           <p>Giriş: <a href="${loginUrl}" style="color:#9a7b4f">${loginUrl}</a></p>`,
        );
        const result = await sendMail(target.email, subject, text, html);
        emailSent = result.success;
        emailDetail = result.detail;
      }
    }

    adminAudit(superActor(session), target.id, 'password.reset', {
      tenantId: target.tenant_id,
      username: target.username,
      mustChangePassword: mustChange === 1,
      generated,
      sendEmail: wantsEmail,
      emailSent,
      emailError: wantsEmail && emailSent === false ? emailDetail : undefined,
      ip: clientIp(req),
    });

    res.json({
      ok: true,
      password,
      emailSent,
      emailDetail,
      user: { id: target.id, username: target.username, email: target.email },
    });
  });

  const startImpersonation: (req: Request, res: Response) => void | Response = (req, res) => {
    const { session } = req as Authed;
    const admin = loadSessionUser(session.userId);
    if (!admin || admin.role !== 'super_admin' || !admin.is_active) {
      return fail(res, 403, 'Bu işlem için süper admin yetkisi gerekiyor.');
    }
    const target = findTargetUser(String(req.params.id || ''));
    if (!target) return fail(res, 404, 'Hedef kullanıcı bulunamadı.');
    if (target.role === 'super_admin' || target.tenant_id === 'platform') {
      return fail(res, 403, 'Süper admin hesabına kullanıcı olarak girilemez.');
    }
    if (!target.is_active) return fail(res, 403, 'Hedef hesap dondurulmuş.');

    const expiresAt = Date.now() + 3600_000;
    const adminEmail = admin.email || admin.username;
    setSessionCookie(req, res, {
      userId: target.id,
      tenantId: target.tenant_id,
      role: target.role,
      sv: target.session_version ?? 0,
      imp: { adminId: admin.id, adminEmail, exp: expiresAt },
    });
    adminAudit(
      { id: admin.id, email: adminEmail },
      target.id,
      'impersonation.start',
      {
        tenantId: target.tenant_id,
        targetUsername: target.username,
        targetEmail: target.email,
        expiresAt,
        ip: clientIp(req),
      },
    );
    res.json({
      ok: true,
      impersonation: {
        adminId: admin.id,
        adminEmail,
        targetName: target.username,
        targetEmail: target.email,
        expiresAt,
      },
    });
  };

  app.post('/api/super/tenants/:id/impersonate', requireSuper, startImpersonation);
  app.post('/api/super/users/:id/impersonate', requireSuper, startImpersonation);

  app.post('/api/super/tenants/:id/license', requireSuper, (req, res) => {
    const tenantId = req.params.id;
    const plan = String(req.body?.plan || '') as PlanId;
    const mode = req.body?.mode === 'extend' ? 'extend' : 'supersede';
    if (!PLANS[plan]) return fail(res, 400, 'Geçersiz paket.');
    if (!db.prepare('SELECT 1 FROM tenants WHERE id = ?').get(tenantId)) return fail(res, 404, 'Kiracı bulunamadı.');

    grantLicense(tenantId, plan, mode);
    audit(tenantId, 'super_admin', 'license.grant', `${plan}/${mode}`, clientIp(req));
    res.json({ success: true });
  });

  app.post('/api/super/tenants/:id/temp-access', requireSuper, (req, res) => {
    const { session } = req as Authed;
    const tenantId = resolveTenantId(String(req.params.id || ''));
    if (!tenantId) return fail(res, 404, 'Hedef kurum veya kullanıcı bulunamadı.');
    if (tenantId === 'platform') return fail(res, 400, 'Platform hesabına geçici erişim verilemez.');

    const hours = Number(req.body?.hours);
    const minutesInput = Number(req.body?.minutes);
    let minutes = 0;
    if (Number.isFinite(hours) && hours > 0) minutes = Math.round(hours * 60);
    else if (Number.isFinite(minutesInput) && minutesInput > 0) minutes = Math.round(minutesInput);
    if (!(minutes > 0)) return fail(res, 400, 'Geçerli bir süre girin.');
    if (minutes > 60 * 24 * 30) return fail(res, 400, 'Geçici erişim en fazla 30 gün olabilir.');

    const note = clean(req.body?.note, 500);
    const previous = getTempFullAccess(tenantId);
    const actor = superActor(session);
    const now = new Date();
    const until = new Date(now.getTime() + minutes * 60000).toISOString();

    getDb()
      .prepare(
        'UPDATE tenants SET temp_full_access_until = ?, temp_full_access_granted_by = ?, temp_full_access_reason = ? WHERE id = ?',
      )
      .run(until, actor.email, note || null, tenantId);
    adminAudit(actor, tenantId, 'temp_access.grant', {
      at: now.toISOString(),
      durationMinutes: minutes,
      until,
      previousUntil: previous.until,
      note: note || null,
      ip: clientIp(req),
    });
    res.json({ success: true, tenant_id: tenantId, temp_full_access_until: until, duration_minutes: minutes });
  });

  app.delete('/api/super/tenants/:id/temp-access', requireSuper, (req, res) => {
    const { session } = req as Authed;
    const tenantId = resolveTenantId(String(req.params.id || ''));
    if (!tenantId) return fail(res, 404, 'Hedef kurum veya kullanıcı bulunamadı.');

    const previous = getTempFullAccess(tenantId);
    const stored = getDb().prepare('SELECT temp_full_access_until FROM tenants WHERE id = ?').get(tenantId) as
      | { temp_full_access_until: string | null }
      | undefined;
    const note = clean(req.body?.note, 500);
    const actor = superActor(session);

    getDb()
      .prepare(
        'UPDATE tenants SET temp_full_access_until = NULL, temp_full_access_granted_by = NULL, temp_full_access_reason = NULL WHERE id = ?',
      )
      .run(tenantId);
    adminAudit(actor, tenantId, 'temp_access.revoke', {
      at: nowIso(),
      previousUntil: previous.active ? previous.until : stored?.temp_full_access_until ?? null,
      note: note || null,
      ip: clientIp(req),
    });
    res.json({ success: true, tenant_id: tenantId });
  });

  app.put('/api/super/tenants/:id/extra-rsvp', requireSuper, (req, res) => {
    const extra = Math.max(0, Math.min(100000, Math.floor(Number(req.body?.extra) || 0)));
    db.prepare('UPDATE tenants SET extra_rsvp = ? WHERE id = ?').run(extra, req.params.id);
    res.json({ success: true, extra });
  });

  app.put('/api/super/tenants/:id/white-label', requireSuper, (req, res) => {
    db.prepare('UPDATE tenants SET white_label = ? WHERE id = ?').run(req.body?.enabled ? 1 : 0, req.params.id);
    res.json({ success: true });
  });

  app.put('/api/super/tenants/:id/status', requireSuper, (req, res) => {
    db.prepare('UPDATE users SET is_active = ? WHERE tenant_id = ?').run(req.body?.isActive ? 1 : 0, req.params.id);
    res.json({ success: true });
  });

  app.delete('/api/super/tenants/:id', requireSuper, (req, res) => {
    const id = req.params.id;
    if (id === 'platform') return fail(res, 400, 'Platform kiracısı silinemez.');
    purgeTenantData(id);
    audit(null, 'super_admin', 'tenant.delete', `Kiracı silindi (tenant: ${id})`, clientIp(req));
    res.json({ success: true });
  });

  app.get('/api/super/requests', requireSuper, (_req, res) => {
    res.json(
      db
        .prepare(
          `SELECT r.*, t.name AS tenant_name, t.owner_email,
                  (SELECT u.username FROM users u WHERE u.tenant_id = t.id ORDER BY u.created_at LIMIT 1) AS owner_username,
                  (SELECT l.plan FROM licenses l WHERE l.tenant_id = t.id AND l.status='active' ORDER BY l.end_date DESC LIMIT 1) AS current_plan
           FROM upgrade_requests r JOIN tenants t ON t.id = r.tenant_id
           ORDER BY CASE r.status WHEN 'pending' THEN 0 WHEN 'contacted' THEN 1 ELSE 2 END, r.created_at DESC LIMIT 200`,
        )
        .all(),
    );
  });

  app.put('/api/super/requests/:id', requireSuper, (req, res) => {
    const adminNote = clean(req.body?.admin_note, 800);
    const existing = db.prepare('SELECT * FROM upgrade_requests WHERE id = ?').get(req.params.id) as
      | { id: string; tenant_id: string; requested_plan: string; request_type: string }
      | undefined;
    if (!existing) return fail(res, 404, 'Talep bulunamadı.');

    if (req.body?.apply === true) {
      const plan = existing.requested_plan as PlanId;
      if (!PLANS[plan]) return fail(res, 400, 'Talepteki paket geçersiz.');
      if (existing.tenant_id === 'platform') return fail(res, 400, 'Platform hesabı değiştirilemez.');
      const mode = req.body?.mode === 'extend' ? 'extend' : 'supersede';
      grantLicense(existing.tenant_id, plan, mode);
      audit(existing.tenant_id, 'super_admin', 'license.grant', `talep onayı: ${plan}/${mode} (${existing.request_type || 'upgrade'})`, clientIp(req));
      db.prepare("UPDATE upgrade_requests SET status = 'closed', admin_note = ?, handled_at = ? WHERE id = ?")
        .run(adminNote, nowIso(), req.params.id);
      return res.json({ success: true, applied: plan });
    }

    const status = String(req.body?.status || '');
    if (!['pending', 'contacted', 'closed'].includes(status)) return fail(res, 400, 'Geçersiz durum.');
    db.prepare('UPDATE upgrade_requests SET status = ?, admin_note = ?, handled_at = ? WHERE id = ?')
      .run(status, adminNote, status === 'pending' ? null : nowIso(), req.params.id);
    res.json({ success: true });
  });

  app.get('/api/super/orders', requireSuper, (_req, res) => {
    res.json(db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200').all());
  });

  app.get('/api/super/contact-messages', requireSuper, (_req, res) => {
    res.json(db.prepare('SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 300').all());
  });

  app.put('/api/super/contact-messages/:id', requireSuper, (req, res) => {
    const status = ['new', 'read', 'replied'].includes(String(req.body?.status)) ? String(req.body.status) : null;
    if (!status) return fail(res, 400, 'Geçersiz durum.');
    const info = db.prepare('UPDATE contact_messages SET status = ? WHERE id = ?').run(status, req.params.id);
    if (!info.changes) return fail(res, 404, 'Mesaj bulunamadı.');
    res.json({ success: true });
  });

  app.put('/api/super/orders/:id', requireSuper, (req, res) => {
    const status = ['new', 'contacted', 'closed'].includes(req.body?.status) ? req.body.status : null;
    if (!status) return fail(res, 400, 'Geçersiz durum.');
    db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, req.params.id);
    res.json({ success: true });
  });

  app.get('/api/super/site-settings', requireSuper, (_req, res) => {
    const settings = getSiteSettings();
    res.json({ ...settings, smtp_pass: maskSecret(decryptSecret(settings.smtp_pass)) });
  });

  app.put('/api/super/site-settings', requireSuper, (req, res) => {
    const allowed = [
      'brand_name', 'whatsapp_number', 'support_email', 'about_text', 'contact_text',
      'smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from', 'smtp_secure', 'plan_prices',
      'kvkk_text', 'cookie_policy_text', 'privacy_policy_text', 'terms_text',
      'maintenance_mode', 'maintenance_message',
    ];
    for (const key of allowed) {
      const value = req.body?.[key];
      if (typeof value !== 'string') continue;
      if (key === 'smtp_pass') {
        if (!value.trim() || value.includes('••••')) continue;
        setSiteSetting(key, encryptSecret(value));
        continue;
      }
      setSiteSetting(key, value);
    }
    res.json({ success: true });
  });
}

export interface ThemeMeta {
  id: string;
  name: string;
  tagline: string;
  mood: string;
  /** Preview colours so the landing gallery renders without extra assets. */
  colors: [string, string, string];
  premium: boolean;
}

export const THEME_META: ThemeMeta[] = [
  { id: 'klasik', name: 'Klasik', tagline: 'Zamansız zarafet', mood: 'Fildişi & altın', colors: ['#f7f1e6', '#c2a173', '#2f2620'], premium: false },
  { id: 'bohem', name: 'Bohem', tagline: 'Kır havası', mood: 'Kum & terracotta', colors: ['#f4ece2', '#c07a5b', '#3d3129'], premium: false },
  { id: 'minimal', name: 'Minimal', tagline: 'Sade ve net', mood: 'Beyaz & grafit', colors: ['#ffffff', '#111827', '#6b7280'], premium: true },
  { id: 'altin-varak', name: 'Altın Varak', tagline: 'Gösterişli dokunuş', mood: 'Gece & altın', colors: ['#14110f', '#d4af37', '#f5e6c8'], premium: true },
  { id: 'cicekli', name: 'Çiçekli', tagline: 'Romantik bahçe', mood: 'Pudra & gül', colors: ['#fdf2f4', '#d98a9b', '#4a2f36'], premium: true },
  { id: 'modern', name: 'Modern', tagline: 'Çağdaş çizgiler', mood: 'Lacivert & kireç', colors: ['#0f172a', '#e2e8f0', '#94a3b8'], premium: true },
  { id: 'romantik', name: 'Romantik', tagline: 'Yumuşak ışık', mood: 'Şeftali & krem', colors: ['#fff7f1', '#e8a87c', '#4b372c'], premium: true },
  { id: 'zeytin', name: 'Zeytin', tagline: 'Ege esintisi', mood: 'Zeytin & taş', colors: ['#f3f2ea', '#6b7f4b', '#33392b'], premium: true },
  { id: 'gece-mavisi', name: 'Gece Mavisi', tagline: 'Derin ve sakin', mood: 'Gece & yıldız', colors: ['#0b1b2b', '#7fb3d5', '#e6f0f6'], premium: true },
  { id: 'kina', name: 'Kına', tagline: 'Geleneksel sıcaklık', mood: 'Bordo & bakır', colors: ['#2b0f14', '#c0392b', '#e8c39e'], premium: true },
];
