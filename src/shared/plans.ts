// Shared plan catalogue. Server gates features from here; the landing page
// renders the same data, so pricing can never drift from the backend rules.

export type PlanId = 'trial' | 'monthly' | 'quarterly' | 'semiannual' | 'yearly';

export interface PlanFeatures {
  /** Live countdown + map + calendar export on the public invitation. */
  countdown: boolean;
  music: boolean;
  /** Name-personalised WhatsApp invite links (?misafir=...). */
  personalLinks: boolean;
  /** Multi-language public invitation. */
  multiLanguage: boolean;
  /** QR memory wall: guests upload photos/videos. */
  memoryWall: boolean;
  /** Excel / PDF guest list export. */
  guestExport: boolean;
  /** Multiple events per account (kına + nişan + düğün). */
  multiEvent: boolean;
  /** White-label: remove Polimersoft footer on invitations. */
  whiteLabel: boolean;
  /** Extra staff accounts under the same tenant. */
  teamMembers: boolean;
  /** Seating plan / table assignment. */
  seating: boolean;
  /** IBAN / gift card block. */
  giftBox: boolean;
  prioritySupport: boolean;
}

export interface PlanDef {
  id: PlanId;
  days: number;
  /** Max simultaneous (non-archived) invitations. null = unlimited */
  maxEvents: number | null;
  /** Max RSVP records across the account. null = unlimited */
  maxRsvp: number | null;
  /** Max uploaded memory-wall files. null = unlimited */
  maxMedia: number | null;
  /** Number of selectable themes. */
  themeCount: number;
  popular: boolean;
  features: PlanFeatures;
}

const OFF: PlanFeatures = {
  countdown: false,
  music: false,
  personalLinks: false,
  multiLanguage: false,
  memoryWall: false,
  guestExport: false,
  multiEvent: false,
  whiteLabel: false,
  teamMembers: false,
  seating: false,
  giftBox: false,
  prioritySupport: false,
};

export const PLANS: Record<PlanId, PlanDef> = {
  trial: {
    id: 'trial',
    days: 7,
    maxEvents: 1,
    maxRsvp: 25,
    maxMedia: 0,
    themeCount: 2,
    popular: false,
    features: { ...OFF, countdown: true, seating: true, giftBox: true },
  },
  monthly: {
    id: 'monthly',
    days: 30,
    maxEvents: 1,
    maxRsvp: 250,
    maxMedia: 0,
    themeCount: 10,
    popular: false,
    features: {
      ...OFF,
      countdown: true,
      music: true,
      personalLinks: true,
      seating: true,
      giftBox: true,
    },
  },
  quarterly: {
    id: 'quarterly',
    days: 90,
    maxEvents: 3,
    maxRsvp: null,
    maxMedia: null,
    themeCount: 10,
    popular: true,
    features: {
      ...OFF,
      countdown: true,
      music: true,
      personalLinks: true,
      multiLanguage: true,
      memoryWall: true,
      guestExport: true,
      multiEvent: true,
      seating: true,
      giftBox: true,
      prioritySupport: true,
    },
  },
  semiannual: {
    id: 'semiannual',
    days: 180,
    maxEvents: 25,
    maxRsvp: null,
    maxMedia: null,
    themeCount: 10,
    popular: false,
    features: {
      countdown: true,
      music: true,
      personalLinks: true,
      multiLanguage: true,
      memoryWall: true,
      guestExport: true,
      multiEvent: true,
      whiteLabel: true,
      teamMembers: true,
      seating: true,
      giftBox: true,
      prioritySupport: true,
    },
  },
  yearly: {
    id: 'yearly',
    days: 365,
    maxEvents: null,
    maxRsvp: null,
    maxMedia: null,
    themeCount: 10,
    popular: false,
    features: {
      countdown: true,
      music: true,
      personalLinks: true,
      multiLanguage: true,
      memoryWall: true,
      guestExport: true,
      multiEvent: true,
      whiteLabel: true,
      teamMembers: true,
      seating: true,
      giftBox: true,
      prioritySupport: true,
    },
  },
};

export const PLAN_ORDER: PlanId[] = ['trial', 'monthly', 'quarterly', 'semiannual', 'yearly'];

export const EVENT_TYPES = ['dugun', 'nisan', 'kina', 'sunnet', 'nikah'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export function planDef(id: string | null | undefined): PlanDef {
  return PLANS[(id as PlanId) ?? 'trial'] ?? PLANS.trial;
}
