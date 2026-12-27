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

export interface TempFullAccess {
  active: boolean;
  /** Effective ISO end time; null when no temporary access is active. */
  until: string | null;
  grantedBy: string | null;
  reason: string | null;
  remainingMs: number;
}

/**
 * Single source of truth for the "VIP demo / temporary full access" override.
 * Stored on the tenant so granting or expiring a license never mutates the
 * customer's original plan or end date. Access ends automatically once the
 * stored timestamp is in the past; no cron or manual cleanup is required.
 */
export function getTempFullAccess(tenantId: string): TempFullAccess {
  const row = getDb()
    .prepare(
      'SELECT temp_full_access_until, temp_full_access_granted_by, temp_full_access_reason FROM tenants WHERE id = ?',
    )
    .get(tenantId) as
    | {
        temp_full_access_until: string | null;
        temp_full_access_granted_by: string | null;
        temp_full_access_reason: string | null;
      }
    | undefined;
  const raw = row?.temp_full_access_until ?? null;
  const untilMs = raw ? new Date(raw).getTime() : NaN;
  if (!raw || !Number.isFinite(untilMs) || untilMs <= Date.now()) {
    return { active: false, until: null, grantedBy: null, reason: null, remainingMs: 0 };
  }
  return {
    active: true,
    until: new Date(untilMs).toISOString(),
    grantedBy: row?.temp_full_access_granted_by ?? null,
    reason: row?.temp_full_access_reason ?? null,
    remainingMs: untilMs - Date.now(),
  };
}

export function hasFullAccess(tenantId: string): boolean {
  return getTempFullAccess(tenantId).active;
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
  const temp = getTempFullAccess(tenantId);
  const license = getActiveLicense(tenantId);
  if (!license) {
    const latest = getLatestLicense(tenantId);
    if (temp.active) {
      return {
        license: latest,
        daysLeft: Math.max(1, Math.ceil(temp.remainingMs / 86400000)),
        state: 'active',
      };
    }
    return latest ? { license: latest, daysLeft: 0, state: 'expired' } : { license: null, daysLeft: null, state: 'none' };
  }
  const daysLeft = Math.ceil((new Date(license.end_date).getTime() - Date.now()) / 86400000);
  if (temp.active) return { license, daysLeft, state: 'active' };
  return { license, daysLeft, state: daysLeft <= 5 ? 'expiring' : 'active' };
}

/** The customer's own plan, ignoring any temporary full-access override. */
export function tenantBasePlan(tenantId: string): PlanId {
  return (getActiveLicense(tenantId)?.plan as PlanId) || 'trial';
}

/**
 * Effective plan used by every feature/limit gate. While VIP demo is active the
 * tenant is evaluated as `yearly` (all features on, every numeric limit
 * unlimited) without touching the stored license row.
 */
export function tenantPlan(tenantId: string): PlanId {
  if (hasFullAccess(tenantId)) return 'yearly';
  return tenantBasePlan(tenantId);
}

export function planOf(tenantId: string) {
  return planDef(tenantPlan(tenantId));
}

export function featureOn(tenantId: string, feature: keyof PlanFeatures): boolean {
  if (hasFullAccess(tenantId)) return true;
  if (!getActiveLicense(tenantId)) return false;
  return planOf(tenantId).features[feature] === true;
}

/** RSVP cap for the account, including any paid extra quota. */
export function rsvpLimit(tenantId: string): number | null {
  if (hasFullAccess(tenantId)) return null;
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
