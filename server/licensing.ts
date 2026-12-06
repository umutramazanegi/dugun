import crypto from 'crypto';
import { getDb, nowIso, getSiteSettings } from './db';
import { planDef, type PlanId, type PlanFeatures } from '../src/shared/plans';

export const uuid = () => crypto.randomUUID();

export interface LicenseRow {
  id: string;
  tenant_id: string;
  plan: PlanId;
  status: 'active' | 'superseded' | 'expired';
  start_date: string;
  end_date: string;
}

export function getActiveLicense(tenantId: string): LicenseRow | null {
  const now = nowIso();
  return (
    (getDb()
      .prepare(
        `SELECT * FROM licenses WHERE tenant_id = ? AND status = 'active'
         AND start_date <= ? AND end_date >= ? ORDER BY end_date DESC LIMIT 1`,
      )
      .get(tenantId, now, now) as LicenseRow | undefined) ?? null
  );
}

export function getLatestLicense(tenantId: string): LicenseRow | null {
  return (
    (getDb()
      .prepare('SELECT * FROM licenses WHERE tenant_id = ? ORDER BY end_date DESC LIMIT 1')
      .get(tenantId) as LicenseRow | undefined) ?? null
  );
}

export type LicenseState = 'active' | 'expiring' | 'expired' | 'none';

export function licenseStatus(tenantId: string): {
  license: LicenseRow | null;
  daysLeft: number | null;
  state: LicenseState;
} {
  const license = getActiveLicense(tenantId);
  if (!license) {
    const latest = getLatestLicense(tenantId);
    return latest ? { license: latest, daysLeft: 0, state: 'expired' } : { license: null, daysLeft: null, state: 'none' };
  }
  const daysLeft = Math.ceil((new Date(license.end_date).getTime() - Date.now()) / 86400000);
  return { license, daysLeft, state: daysLeft <= 5 ? 'expiring' : 'active' };
}

export function tenantPlan(tenantId: string): PlanId {
  return (getActiveLicense(tenantId)?.plan as PlanId) || 'trial';
}

export function planOf(tenantId: string) {
  return planDef(tenantPlan(tenantId));
}

export function featureOn(tenantId: string, feature: keyof PlanFeatures): boolean {
  if (!getActiveLicense(tenantId)) return false;
  return planOf(tenantId).features[feature] === true;
}

/** RSVP cap for the account, including any paid extra quota. */
export function rsvpLimit(tenantId: string): number | null {
  const base = planOf(tenantId).maxRsvp;
  if (base === null) return null;
  const row = getDb().prepare('SELECT extra_rsvp FROM tenants WHERE id = ?').get(tenantId) as
    | { extra_rsvp: number }
    | undefined;
  return base + Math.max(0, Number(row?.extra_rsvp || 0));
}

export function rsvpUsage(tenantId: string): number {
  return (
    getDb().prepare('SELECT COUNT(*) AS c FROM guests WHERE tenant_id = ?').get(tenantId) as { c: number }
  ).c;
}

export function eventLimit(tenantId: string): number | null {
  return planOf(tenantId).maxEvents;
}

export function eventUsage(tenantId: string): number {
  return (
    getDb()
      .prepare('SELECT COUNT(*) AS c FROM events WHERE tenant_id = ? AND is_archived = 0')
      .get(tenantId) as { c: number }
  ).c;
}

export function mediaLimit(tenantId: string): number | null {
  return planOf(tenantId).maxMedia;
}

export function mediaUsage(tenantId: string): number {
  return (
    getDb().prepare('SELECT COUNT(*) AS c FROM memories WHERE tenant_id = ?').get(tenantId) as { c: number }
  ).c;
}

export function limitsSummary(tenantId: string) {
  return {
    events: { used: eventUsage(tenantId), max: eventLimit(tenantId) },
    rsvp: { used: rsvpUsage(tenantId), max: rsvpLimit(tenantId) },
    media: { used: mediaUsage(tenantId), max: mediaLimit(tenantId) },
  };
}

// ---------- Messaging template helpers ----------

export function istanbulParts() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '01';
  return { y: Number(get('year')), m: Number(get('month')), d: Number(get('day')) };
}

export function siteHost() {
  const s = getSiteSettings();
  return s.brand_name;
}
