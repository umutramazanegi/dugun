import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { decryptSecret, encryptSecret } from './security';
import { INTRO_CATEGORIES, INTRO_POSTER_URL, INTRO_VIDEO_URL, INTRO_VIDEOS } from './intros';

export type DB = Database.Database;

const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), 'data');
export const DB_FILE = path.join(DATA_DIR, 'dugun.db');
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(DATA_DIR, 'uploads');

let db: DB | null = null;

export function getDb(): DB {
  if (db) return db;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  db = new Database(DB_FILE);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

export const nowIso = () => new Date().toISOString();

const SCHEMA = `
CREATE TABLE IF NOT EXISTS tenants (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'couple',
  owner_email TEXT,
  phone TEXT,
  extra_rsvp INTEGER NOT NULL DEFAULT 0,
  white_label INTEGER NOT NULL DEFAULT 0,
  temp_full_access_until TEXT,
  temp_full_access_granted_by TEXT,
  temp_full_access_reason TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS AdminAuditLogs (
  actor_id TEXT,
  actor_email TEXT,
  target_id TEXT,
  action TEXT NOT NULL,
  details TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_adminauditlogs_target ON AdminAuditLogs(target_id, created_at);
CREATE INDEX IF NOT EXISTS idx_adminauditlogs_created ON AdminAuditLogs(created_at);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  tenant_id TEXT,
  username TEXT NOT NULL UNIQUE,
  password TEXT NOT NULL,
  email TEXT,
  email_verified INTEGER NOT NULL DEFAULT 0,
  google_id TEXT,
  role TEXT NOT NULL DEFAULT 'owner',
  is_active INTEGER NOT NULL DEFAULT 1,
  must_change_password INTEGER NOT NULL DEFAULT 0,
  session_version INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS licenses (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  plan TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_licenses_tenant ON licenses(tenant_id, status);

CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'dugun',
  title TEXT,
  bride_name TEXT,
  groom_name TEXT,
  bride_parents TEXT,
  groom_parents TEXT,
  event_at TEXT,
  venue_name TEXT,
  venue_address TEXT,
  map_url TEXT,
  kina_at TEXT,
  kina_venue TEXT,
  theme TEXT NOT NULL DEFAULT 'klasik',
  palette TEXT,
  font_pair TEXT,
  hero_photo TEXT,
  gallery_images TEXT,
  audio_url TEXT,
  story TEXT,
  timeline TEXT,
  invitation_text TEXT,
  show_countdown INTEGER NOT NULL DEFAULT 1,
  show_gift INTEGER NOT NULL DEFAULT 0,
  iban TEXT,
  iban_holder TEXT,
  allow_memory_wall INTEGER NOT NULL DEFAULT 1,
  memory_approved INTEGER NOT NULL DEFAULT 0,
  is_published INTEGER NOT NULL DEFAULT 1,
  is_archived INTEGER NOT NULL DEFAULT 0,
  view_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_events_tenant ON events(tenant_id);

CREATE TABLE IF NOT EXISTS guests (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  adults INTEGER NOT NULL DEFAULT 0,
  children INTEGER NOT NULL DEFAULT 0,
  table_no TEXT,
  note TEXT,
  token TEXT,
  invited_via TEXT,
  created_at TEXT NOT NULL,
  responded_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_guests_event ON guests(event_id);
CREATE INDEX IF NOT EXISTS idx_guests_tenant ON guests(tenant_id);

CREATE TABLE IF NOT EXISTS memories (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  guest_name TEXT,
  type TEXT NOT NULL DEFAULT 'image',
  url TEXT NOT NULL,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  ip TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_memories_event ON memories(event_id);

CREATE TABLE IF NOT EXISTS tables_plan (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  name TEXT NOT NULL,
  capacity INTEGER NOT NULL DEFAULT 10,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_tables_event ON tables_plan(event_id);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  tenant_id TEXT,
  customer_name TEXT,
  phone TEXT,
  package_id TEXT,
  note TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS upgrade_requests (
  id TEXT PRIMARY KEY,
  tenant_id TEXT NOT NULL,
  requested_plan TEXT NOT NULL,
  request_type TEXT NOT NULL DEFAULT 'upgrade',
  note TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  created_at TEXT NOT NULL,
  handled_at TEXT
);

CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  code_hash TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  tenant_id TEXT,
  actor TEXT,
  action TEXT NOT NULL,
  detail TEXT,
  ip TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  name TEXT,
  email TEXT,
  phone TEXT,
  subject TEXT,
  message TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  ip TEXT,
  mail_status TEXT,
  mail_error TEXT,
  user_agent TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS IntroCategories (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS IntroVideos (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  category_id TEXT,
  title TEXT NOT NULL,
  description TEXT,
  video_url TEXT NOT NULL,
  poster_url TEXT,
  tone TEXT NOT NULL DEFAULT 'light',
  duration_seconds REAL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  show_on_homepage INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_introvideos_category ON IntroVideos(category_id);
`;

const DEFAULT_SETTINGS: Record<string, string> = {
  brand_name: 'Polimersoft',
  whatsapp_number: '',
  support_email: 'info@polimersoft.com',
  about_text:
    'Polimersoft, çiftlerin ve organizasyon ekiplerinin dijital davetiye sürecini tek panelden yönettiği bir platform geliştirir.',
  contact_text: 'Bize info@polimersoft.com adresinden ulaşabilirsiniz.',
  smtp_host: '',
  smtp_port: '587',
  smtp_user: '',
  smtp_pass: '',
  smtp_from: 'Polimersoft <info@polimersoft.com>',
  smtp_secure: 'false',
  plan_prices: '{}',
  kvkk_text: '',
  cookie_policy_text: '',
  privacy_policy_text: '',
  terms_text: '',
};

export function getSiteSetting(key: string, fallback = ''): string {
  const row = getDb().prepare('SELECT value FROM site_settings WHERE key = ?').get(key) as
    | { value: string }
    | undefined;
  return row?.value ?? fallback;
}

export function setSiteSetting(key: string, value: string): void {
  getDb()
    .prepare('INSERT INTO site_settings (key, value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, value);
}

export function getSiteSettings(): Record<string, string> {
  const rows = getDb().prepare('SELECT key, value FROM site_settings').all() as { key: string; value: string }[];
  const out = { ...DEFAULT_SETTINGS };
  for (const r of rows) out[r.key] = r.value ?? '';
  return out;
}

function migrate(database: DB): void {
  const ensure = (table: string, column: string, ddl: string) => {
    const cols = database.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === column)) {
      database.exec(`ALTER TABLE ${table} ADD COLUMN ${ddl}`);
      console.log(`[DB] migrated ${table}.${column}`);
    }
  };
  ensure('tenants', 'extra_rsvp', 'extra_rsvp INTEGER NOT NULL DEFAULT 0');
  ensure('tenants', 'white_label', 'white_label INTEGER NOT NULL DEFAULT 0');
  ensure('tenants', 'temp_full_access_until', 'temp_full_access_until TEXT');
  ensure('tenants', 'temp_full_access_granted_by', 'temp_full_access_granted_by TEXT');
  ensure('tenants', 'temp_full_access_reason', 'temp_full_access_reason TEXT');
  database.exec(
    `CREATE TABLE IF NOT EXISTS AdminAuditLogs (
       actor_id TEXT,
       actor_email TEXT,
       target_id TEXT,
       action TEXT NOT NULL,
       details TEXT,
       created_at TEXT NOT NULL
     );
     CREATE INDEX IF NOT EXISTS idx_adminauditlogs_target ON AdminAuditLogs(target_id, created_at);
     CREATE INDEX IF NOT EXISTS idx_adminauditlogs_created ON AdminAuditLogs(created_at);`,
  );
  ensure('tenants', 'kind', "kind TEXT NOT NULL DEFAULT 'couple'");
  ensure('tenants', 'phone', 'phone TEXT');
  ensure('events', 'view_count', 'view_count INTEGER NOT NULL DEFAULT 0');
  ensure('events', 'memory_approved', 'memory_approved INTEGER NOT NULL DEFAULT 0');
  ensure('events', 'type', "type TEXT NOT NULL DEFAULT 'dugun'");
  ensure('events', 'is_archived', 'is_archived INTEGER NOT NULL DEFAULT 0');
  ensure('events', 'intro_video', 'intro_video TEXT');
  ensure('upgrade_requests', 'request_type', "request_type TEXT NOT NULL DEFAULT 'upgrade'");
  ensure('users', 'google_id', 'google_id TEXT');
  ensure('users', 'must_change_password', 'must_change_password INTEGER NOT NULL DEFAULT 0');
  ensure('users', 'session_version', 'session_version INTEGER NOT NULL DEFAULT 0');
  database.exec('CREATE INDEX IF NOT EXISTS idx_users_google_id ON users(google_id)');
  ensure('users', 'consent_marketing', 'consent_marketing INTEGER NOT NULL DEFAULT 0');
  ensure('users', 'consent_at', 'consent_at TEXT');
  ensure('users', 'consent_source', 'consent_source TEXT');
  ensure('users', 'consent_ip', 'consent_ip TEXT');
  ensure('users', 'unsubscribe_token', 'unsubscribe_token TEXT');
  ensure('users', 'unsubscribed_at', 'unsubscribed_at TEXT');
  ensure('contact_messages', 'phone', 'phone TEXT');
  ensure('contact_messages', 'subject', 'subject TEXT');
  ensure('contact_messages', 'status', "status TEXT NOT NULL DEFAULT 'new'");
  ensure('contact_messages', 'mail_status', 'mail_status TEXT');
  ensure('contact_messages', 'mail_error', 'mail_error TEXT');
  ensure('contact_messages', 'user_agent', 'user_agent TEXT');
  ensure('contact_messages', 'consent_marketing', 'consent_marketing INTEGER NOT NULL DEFAULT 0');
  ensure('contact_messages', 'consent_at', 'consent_at TEXT');
  ensure('contact_messages', 'consent_source', 'consent_source TEXT');
  ensure('contact_messages', 'consent_ip', 'consent_ip TEXT');
  ensure('contact_messages', 'unsubscribe_token', 'unsubscribe_token TEXT');
  ensure('contact_messages', 'unsubscribed_at', 'unsubscribed_at TEXT');

  // Encrypt any legacy plaintext SMTP password already stored in site_settings.
  const smtpPass = database.prepare("SELECT value FROM site_settings WHERE key = 'smtp_pass'").get() as
    | { value: string | null }
    | undefined;
  if (smtpPass?.value && !smtpPass.value.startsWith('enc:v1:')) {
    const plain = decryptSecret(smtpPass.value);
    if (plain) {
      setSiteSetting('smtp_pass', encryptSecret(plain));
      console.log('[DB] migrated site_settings.smtp_pass to encrypted storage');
    }
  }
}

function seed(database: DB): void {
  const insertSetting = database.prepare('INSERT INTO site_settings (key,value) VALUES (?,?) ON CONFLICT(key) DO NOTHING');
  for (const [k, v] of Object.entries(DEFAULT_SETTINGS)) insertSetting.run(k, v);

  const existing = database.prepare("SELECT id FROM users WHERE role = 'super_admin' LIMIT 1").get() as
    | { id: string }
    | undefined;
  if (existing) return;

  const superUser = process.env.SUPER_ADMIN_USER || 'admin';
  let superPass = (process.env.SUPER_ADMIN_PASSWORD || '').trim();
  let generated = false;
  if (!superPass) {
    superPass = crypto.randomBytes(18).toString('base64url');
    generated = true;
  }

  database.prepare('INSERT OR IGNORE INTO tenants (id,name,kind,owner_email,created_at) VALUES (?,?,?,?,?)')
    .run('platform', 'Polimersoft', 'agency', DEFAULT_SETTINGS.support_email, nowIso());
  database.prepare(
    'INSERT INTO users (id,tenant_id,username,password,email,email_verified,role,is_active,created_at) VALUES (?,?,?,?,?,1,?,1,?)',
  ).run('super-admin', 'platform', superUser, bcrypt.hashSync(superPass, 10), DEFAULT_SETTINGS.support_email, 'super_admin', nowIso());
  const end = new Date();
  end.setFullYear(end.getFullYear() + 10);
  database.prepare(
    'INSERT INTO licenses (id,tenant_id,plan,status,start_date,end_date,created_at) VALUES (?,?,?,?,?,?,?)',
  ).run(crypto.randomUUID(), 'platform', 'yearly', 'active', nowIso(), end.toISOString(), nowIso());

  if (generated) {
    console.warn(`[DB] SUPER_ADMIN_PASSWORD is not set. Generated one-time super admin password for "${superUser}": ${superPass}`);
  } else {
    console.log(`[DB] Super admin ready: ${superUser}`);
  }
}

function seedIntros(database: DB): void {
  const now = nowIso();
  const upsertCategory = database.prepare(
    `INSERT INTO IntroCategories (id, slug, name, description, sort_order, is_active, created_at)
     VALUES (?, ?, ?, ?, ?, 1, ?)
     ON CONFLICT(slug) DO UPDATE SET
       name = excluded.name,
       description = excluded.description,
       sort_order = excluded.sort_order,
       is_active = 1`,
  );
  for (const c of INTRO_CATEGORIES) {
    upsertCategory.run(c.id, c.slug, c.name, c.description, c.sort_order, now);
  }

  const categoryIds = new Map<string, string>();
  for (const row of database.prepare('SELECT id, slug FROM IntroCategories').all() as { id: string; slug: string }[]) {
    categoryIds.set(row.slug, row.id);
  }

  const upsertVideo = database.prepare(
    `INSERT INTO IntroVideos
       (id, slug, category_id, title, description, video_url, poster_url, tone, duration_seconds, sort_order, is_active, show_on_homepage, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1, ?, ?)
     ON CONFLICT(slug) DO UPDATE SET
       category_id = excluded.category_id,
       title = excluded.title,
       description = excluded.description,
       video_url = excluded.video_url,
       poster_url = excluded.poster_url,
       tone = excluded.tone,
       duration_seconds = excluded.duration_seconds,
       sort_order = excluded.sort_order,
       is_active = 1,
       show_on_homepage = 1,
       updated_at = excluded.updated_at`,
  );
  for (const v of INTRO_VIDEOS) {
    upsertVideo.run(
      `intro-video-${v.slug}`,
      v.slug,
      categoryIds.get(v.category) || null,
      v.title,
      v.description,
      INTRO_VIDEO_URL(v.slug),
      INTRO_POSTER_URL(v.slug),
      v.tone,
      v.duration,
      v.sort_order,
      now,
      now,
    );
  }
  console.log(`[DB] Intro videos ready: ${INTRO_VIDEOS.length} (${INTRO_CATEGORIES.length} categories)`);
}

export function initDb(): void {
  const database = getDb();
  database.exec(SCHEMA);
  migrate(database);
  seed(database);
  seedIntros(database);
  console.log(`[DB] SQLite ready at ${DB_FILE}`);
  console.log(`[DB] Uploads at ${UPLOAD_DIR}`);
}

export function audit(tenantId: string | null, actor: string, action: string, detail: string, ip: string): void {
  getDb()
    .prepare('INSERT INTO audit_logs (id,tenant_id,actor,action,detail,ip,created_at) VALUES (?,?,?,?,?,?,?)')
    .run(crypto.randomUUID(), tenantId, actor, action, detail.slice(0, 500), ip, nowIso());
}
