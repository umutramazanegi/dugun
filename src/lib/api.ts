import type { PlanFeatures } from '../shared/plans';

export interface Me {
  user: { id: string; username: string; email: string | null; role: string; tenant_id: string };
  tenant: { id: string; name: string; kind: string; white_label: number } | null;
  license: { state: 'active' | 'expiring' | 'expired' | 'none'; daysLeft: number | null; license: { plan: string; end_date: string } | null };
  plan: string;
  basePlan?: string;
  temp_full_access_until: string | null;
  features: PlanFeatures;
  limits: {
    events: { used: number; max: number | null };
    rsvp: { used: number; max: number | null };
    media: { used: number; max: number | null };
  };
  themeCount: number;
  mustChangePassword?: boolean;
  impersonation?: ImpersonationInfo | null;
}

export interface ImpersonationInfo {
  adminEmail: string;
  targetName: string;
  targetEmail: string | null;
  expiresAt: number;
}

export interface EventRow {
  id: string;
  slug: string;
  type: string;
  title: string | null;
  bride_name: string | null;
  groom_name: string | null;
  bride_parents: string | null;
  groom_parents: string | null;
  event_at: string | null;
  venue_name: string | null;
  venue_address: string | null;
  map_url: string | null;
  kina_at: string | null;
  kina_venue: string | null;
  theme: string;
  palette: string | null;
  font_pair: string | null;
  intro_video?: string | null;
  hero_photo: string | null;
  gallery_images?: string | null;
  gallery?: string[];
  timeline?: { time: string; title: string; note?: string }[];
  audio_url: string | null;
  story: string | null;
  invitation_text: string | null;
  show_countdown: number;
  show_gift: number;
  iban: string | null;
  iban_holder: string | null;
  allow_memory_wall: number;
  memory_approved: number;
  is_published: number;
  is_archived: number;
  view_count: number;
  rsvp_count?: number;
  attending?: number;
  pending_memories?: number;
}

export interface Guest {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  status: 'invited' | 'yes' | 'no' | 'maybe' | 'pending';
  adults: number;
  children: number;
  table_no: string | null;
  note: string | null;
  token: string | null;
  created_at: string;
}

export interface Memory {
  id: string;
  guest_name: string | null;
  type: 'image' | 'video' | 'text';
  url: string;
  message: string | null;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface SuperTenant {
  id: string;
  name: string;
  kind: string;
  owner_email: string | null;
  owner_username: string | null;
  owner_id?: string | null;
  phone?: string | null;
  event_count: number;
  rsvp_count: number;
  extra_rsvp: number;
  white_label: number;
  plan: string | null;
  end_date: string | null;
  temp_full_access_until: string | null;
  temp_full_access_granted_by: string | null;
  temp_full_access_reason: string | null;
  created_at: string;
}

export interface UpgradeRequest {
  id: string;
  requested_plan: string;
  request_type?: 'upgrade' | 'downgrade';
  note: string | null;
  status: 'pending' | 'contacted' | 'closed';
  admin_note: string | null;
  created_at: string;
  tenant_name?: string;
  owner_email?: string | null;
  owner_username?: string | null;
  current_plan?: string | null;
}

export interface ContactMessage {
  id: string;
  name: string | null;
  email: string | null;
  phone: string | null;
  subject: string | null;
  message: string | null;
  status: string | null;
  ip: string | null;
  mail_status: string | null;
  mail_error: string | null;
  created_at: string;
}

export interface PublicSite {
  brand_name: string;
  whatsapp_number: string;
  support_email: string;
  about_text: string;
  contact_text: string;
  plan_prices: Record<string, string>;
  kvkk_text: string;
  cookie_policy_text: string;
  privacy_policy_text: string;
  terms_text: string;
}

export interface PublicIntroCategory {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
}

export interface PublicIntroVideo {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  video_url: string;
  poster_url: string | null;
  tone: 'light' | 'dark';
  duration_seconds: number | null;
  sort_order: number;
  category_id: string | null;
  category_slug: string | null;
  category_name: string | null;
}

export interface PublicIntros {
  categories: PublicIntroCategory[];
  videos: PublicIntroVideo[];
}

export interface PublicInvitation {
  event: {
    id: string;
    slug: string;
    type: string;
    title: string | null;
    brideName: string | null;
    groomName: string | null;
    brideParents: string | null;
    groomParents: string | null;
    eventAt: string | null;
    venueName: string | null;
    venueAddress: string | null;
    mapUrl: string | null;
    kinaAt: string | null;
    kinaVenue: string | null;
    theme: string;
    palette: string | null;
    fontPair: string | null;
    introVideo: PublicIntroVideo | null;
    heroPhoto: string | null;
    gallery: string[];
    audioUrl: string | null;
    story: string | null;
    timeline: { time: string; title: string; note?: string }[];
    invitationText: string | null;
    showCountdown: boolean;
    showGift: boolean;
    iban: string | null;
    ibanHolder: string | null;
    allowMemoryWall: boolean;
  };
  host: string;
  whiteLabel: boolean;
  memories: { id: string; guest_name: string | null; type: string; url: string; message: string | null; created_at: string }[];
  stats: { attending: number; responses: number };
  capabilities: { countdown: boolean; music: boolean; multiLanguage: boolean; memoryWall: boolean };
}

export interface ThemeMeta {
  id: string;
  name: string;
  tagline: string;
  mood: string;
  colors: [string, string, string];
  premium: boolean;
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`/api${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : {};
  if (!res.ok) {
    const error = new Error(data.error || 'İstek başarısız') as Error & { code?: string; status?: number };
    error.code = data.code;
    error.status = res.status;
    throw error;
  }
  return data as T;
}

export const api = {
  get: <T>(p: string) => request<T>(p),
  post: <T>(p: string, b?: unknown) => request<T>(p, { method: 'POST', body: JSON.stringify(b || {}) }),
  put: <T>(p: string, b?: unknown) => request<T>(p, { method: 'PUT', body: JSON.stringify(b || {}) }),
  del: <T>(p: string, body?: unknown) => request<T>(p, { method: 'DELETE', body: body === undefined ? undefined : JSON.stringify(body) }),
};
