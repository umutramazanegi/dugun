import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Crown, Heart, LogOut, Mail, RefreshCw, Settings, ShieldCheck, Trash2, Users } from 'lucide-react';
import { api, type ContactMessage, type Me, type SuperTenant, type UpgradeRequest } from '../lib/api';
import { navigate } from '../lib/router';
import { Badge, Button, Card, Input, Label, Modal, Select, Textarea, cn } from '../components/ui';
import { PLANS, PLAN_ORDER, type PlanId } from '../shared/plans';

const SITE_KEYS: { key: string; label: string; type?: 'text' | 'textarea' }[] = [
  { key: 'brand_name', label: 'Marka adı' },
  { key: 'whatsapp_number', label: 'WhatsApp numarası (905XXXXXXXXX)' },
  { key: 'support_email', label: 'Destek e-postası' },
  { key: 'plan_prices', label: 'Paket fiyatları (JSON: {"monthly":"₺299"})' },
  { key: 'about_text', label: 'Hakkımızda', type: 'textarea' },
  { key: 'contact_text', label: 'İletişim metni', type: 'textarea' },
  { key: 'smtp_host', label: 'SMTP Host' },
  { key: 'smtp_port', label: 'SMTP Port' },
  { key: 'smtp_user', label: 'SMTP Kullanıcı' },
  { key: 'smtp_pass', label: 'SMTP Şifre' },
  { key: 'smtp_from', label: 'SMTP Gönderen' },
  { key: 'kvkk_text', label: 'KVKK metni', type: 'textarea' },
  { key: 'cookie_policy_text', label: 'Çerez politikası', type: 'textarea' },
  { key: 'privacy_policy_text', label: 'Gizlilik politikası', type: 'textarea' },
  { key: 'terms_text', label: 'Kullanım koşulları', type: 'textarea' },
  { key: 'maintenance_message', label: 'Bakım modu mesajı', type: 'textarea' },
];

interface Order {
  id: string;
  customer_name: string;
  phone: string;
  package_id: string | null;
  note: string | null;
  status: string;
  created_at: string;
}

export function SuperAdmin() {
  const [me, setMe] = useState<Me | null>(null);
  const [tenants, setTenants] = useState<SuperTenant[]>([]);
  const [requests, setRequests] = useState<UpgradeRequest[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [stats, setStats] = useState<{ tenants: number; events: number; rsvp: number; media: number; pendingRequests: number; orders: number; messages?: number } | null>(null);
  const [tab, setTab] = useState<'tenants' | 'requests' | 'orders' | 'messages' | 'site'>('tenants');
  const [licenseModal, setLicenseModal] = useState<SuperTenant | null>(null);
  const [extraModal, setExtraModal] = useState<SuperTenant | null>(null);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');
  const [loading, setLoading] = useState(true);

  const notify = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3500); };

  const load = async () => {
    try {
      const meRes = await api.get<Me>('/auth/me');
      if (meRes.user.role !== 'super_admin') { navigate('/login'); return; }
      setMe(meRes);
      const [t, s, cfg, r, o, m] = await Promise.all([
        api.get<SuperTenant[]>('/super/tenants'),
        api.get<typeof stats>('/super/stats'),
        api.get<Record<string, string>>('/super/site-settings'),
        api.get<UpgradeRequest[]>('/super/requests').catch(() => []),
        api.get<Order[]>('/super/orders').catch(() => []),
        api.get<ContactMessage[]>('/super/contact-messages').catch(() => []),
      ]);
      setTenants(t);
      setStats(s);
      setSettings(cfg);
      setRequests(r);
      setOrders(o);
      setContactMessages(m);
    } catch { navigate('/login'); } finally { setLoading(false); }
  };

  useEffect(() => { document.title = 'Süper Admin · Polimersoft'; load(); }, []);

  const logout = async () => { await api.post('/auth/logout'); navigate('/login'); };

  const saveSettings = async () => {
    try { await api.put('/super/site-settings', settings); notify('Site ayarları kaydedildi.'); }
    catch (e) { notify((e as Error).message); }
  };

  const toggleMaintenance = async () => {
    const next = settings.maintenance_mode === '1' ? '0' : '1';
    try {
      await api.put('/super/site-settings', {
        maintenance_mode: next,
        maintenance_message: settings.maintenance_message || '',
      });
      setSettings({ ...settings, maintenance_mode: next });
      notify(next === '1' ? 'Bakım modu açıldı. Ziyaretçiler bakım ekranı görüyor.' : 'Bakım modu kapatıldı. Site yeniden yayında.');
    } catch (e) { notify((e as Error).message); }
  };

  const updateRequest = async (id: string, status: string) => {
    await api.put(`/super/requests/${id}`, { status });
    await load();
    notify('Talep güncellendi.');
  };

  const approveRequest = async (id: string) => {
    if (!confirm('Bu talep onaylanacak ve müşterinin lisansı istenen pakete göre güncellenecek. Devam edilsin mi?')) return;
    try {
      await api.put(`/super/requests/${id}`, { status: 'closed', apply: true });
      await load();
      notify('Talep onaylandı ve lisans uygulandı.');
    } catch (e) { notify((e as Error).message); }
  };

  const updateOrder = async (id: string, status: string) => {
    await api.put(`/super/orders/${id}`, { status });
    await load();
  };

  const updateMessage = async (id: string, status: string) => {
    try {
      await api.put(`/super/contact-messages/${id}`, { status });
      await load();
    } catch (e) { notify((e as Error).message); }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-ink text-sm text-ivory/60">Yükleniyor…</div>;

  return (
    <div className="min-h-screen bg-ink text-ivory">
      {toast && <div className="fixed bottom-6 right-6 z-[80] rounded-xl bg-gold px-4 py-3 text-sm font-semibold text-white shadow-lg">{toast}</div>}

      <header className="border-b border-white/10 bg-[#1b1613]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gold/20 text-gold-soft"><ShieldCheck className="h-4.5 w-4.5" /></span>
            <div>
              <p className="font-display text-sm font-semibold leading-none">Polimersoft Süper Admin</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-ivory/50">{me?.user.username}</p>
            </div>
          </div>
          <Button variant="ghost" size="sm" className="text-ivory/70 hover:bg-white/10" onClick={logout}><LogOut className="h-4 w-4" /> Çıkış</Button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {[
            { l: 'Kiracı', v: stats?.tenants ?? 0, i: Users },
            { l: 'Davetiye', v: stats?.events ?? 0, i: Heart },
            { l: 'LCV', v: stats?.rsvp ?? 0, i: CheckCircle2 },
            { l: 'Medya', v: stats?.media ?? 0, i: RefreshCw },
            { l: 'Talep', v: stats?.pendingRequests ?? 0, i: BellRing },
            { l: 'Sipariş', v: stats?.orders ?? 0, i: Crown },
            { l: 'Mesaj', v: stats?.messages ?? 0, i: Mail },
          ].map((x) => (
            <div key={x.l} className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] uppercase tracking-[0.14em] text-ivory/50">{x.l}</p>
                  <p className="mt-1 font-display text-xl font-semibold">{x.v}</p>
                </div>
                <x.i className="h-4 w-4 text-gold-soft/70" />
              </div>
            </div>
          ))}
        </div>

        <div className="mb-4 flex flex-wrap gap-1 rounded-xl bg-white/[0.04] p-1">
          {([
            ['tenants', 'Kiracılar'],
            ['requests', `Talepler${stats?.pendingRequests ? ` (${stats.pendingRequests})` : ''}`],
            ['orders', `Siparişler${stats?.orders ? ` (${stats.orders})` : ''}`],
            ['messages', `Mesajlar${stats?.messages ? ` (${stats.messages})` : ''}`],
            ['site', 'Site ayarları'],
          ] as const).map(([id, label]) => (
            <button key={id} onClick={() => setTab(id)} className={cn('rounded-lg px-3 py-1.5 text-[11px] font-semibold transition', tab === id ? 'bg-ivory text-ink' : 'text-ivory/70 hover:text-ivory')}>
              {label}
            </button>
          ))}
        </div>

        {tab === 'tenants' && (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[900px] text-left text-[13px]">
              <thead className="bg-white/[0.04] text-[10px] uppercase tracking-[0.14em] text-ivory/50">
                <tr>
                  <th className="px-4 py-3">Kiracı</th><th className="px-4 py-3">Sahip</th><th className="px-4 py-3">Davetiye</th>
                  <th className="px-4 py-3">LCV</th><th className="px-4 py-3">Paket</th><th className="px-4 py-3">Bitiş</th><th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {tenants.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-ivory/50">Henüz kiracı yok.</td></tr>}
                {tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{t.name}</p>
                      <p className="text-[10px] uppercase tracking-wide text-ivory/40">{t.kind === 'agency' ? 'salon / ajans' : 'çift'}</p>
                    </td>
                    <td className="px-4 py-3 text-ivory/70">{t.owner_username}<br /><span className="text-[10px] text-ivory/40">{t.owner_email}</span></td>
                    <td className="px-4 py-3">{t.event_count}</td>
                    <td className="px-4 py-3">{t.rsvp_count}{t.extra_rsvp > 0 && <span className="ml-1 text-[10px] text-[#9fc48a]">+{t.extra_rsvp}</span>}</td>
                    <td className="px-4 py-3">{t.plan ? <Badge tone="gold">{t.plan}</Badge> : <Badge tone="sand">yok</Badge>}</td>
                    <td className="px-4 py-3 text-[11px] text-ivory/60">{t.end_date ? new Date(t.end_date).toLocaleDateString('tr-TR') : '—'}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button onClick={() => setLicenseModal(t)} className="mr-1 rounded-lg bg-gold px-2.5 py-1 text-[10px] font-bold text-white hover:opacity-90">Lisans</button>
                      <button onClick={() => setExtraModal(t)} className="mr-1 rounded-lg border border-[#9fc48a]/40 bg-[#9fc48a]/10 px-2.5 py-1 text-[10px] font-bold text-[#9fc48a] hover:bg-[#9fc48a]/20">+LCV</button>
                      <button onClick={async () => { if (confirm('Kiracı tamamen silinsin mi?')) { await api.del(`/super/tenants/${t.id}`); load(); } }} className="rounded-lg p-1.5 text-rose/80 hover:bg-rose/10"><Trash2 className="h-3.5 w-3.5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'requests' && (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[820px] text-left text-[13px]">
              <thead className="bg-white/[0.04] text-[10px] uppercase tracking-[0.14em] text-ivory/50">
                <tr><th className="px-4 py-3">Kiracı</th><th className="px-4 py-3">İstenen</th><th className="px-4 py-3">Mevcut</th><th className="px-4 py-3">Not</th><th className="px-4 py-3">Tarih</th><th className="px-4 py-3">Durum</th><th className="px-4 py-3"></th></tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {requests.length === 0 && <tr><td colSpan={7} className="px-4 py-8 text-center text-ivory/50">Talep yok.</td></tr>}
                {requests.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3"><p className="font-semibold">{r.tenant_name}</p><p className="text-[10px] text-ivory/40">{r.owner_username}</p></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="gold">{r.requested_plan}</Badge>
                        <Badge tone={r.request_type === 'downgrade' ? 'sand' : 'green'}>{r.request_type === 'downgrade' ? 'Düşürme' : 'Yükseltme'}</Badge>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-ivory/60">{r.current_plan || '—'}</td>
                    <td className="max-w-[200px] px-4 py-3 text-[11px] text-ivory/60">{r.note || '—'}</td>
                    <td className="px-4 py-3 text-[11px] text-ivory/50">{new Date(r.created_at).toLocaleString('tr-TR')}</td>
                    <td className="px-4 py-3"><Badge tone={r.status === 'pending' ? 'amber' : r.status === 'contacted' ? 'gold' : 'sand'}>{r.status === 'pending' ? 'bekliyor' : r.status === 'contacted' ? 'iletişimde' : 'kapandı'}</Badge></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {r.status !== 'closed' && <button onClick={() => approveRequest(r.id)} className="mr-1 rounded-lg bg-[#9fc48a]/20 px-2 py-1 text-[10px] font-bold text-[#9fc48a]">Onayla ve uygula</button>}
                      {r.status !== 'contacted' && r.status !== 'closed' && <button onClick={() => updateRequest(r.id, 'contacted')} className="mr-1 rounded-lg bg-gold/20 px-2 py-1 text-[10px] font-bold text-gold-soft">İletişim</button>}
                      {r.status !== 'closed' && <button onClick={() => updateRequest(r.id, 'closed')} className="rounded-lg bg-white/10 px-2 py-1 text-[10px] font-bold text-ivory/70">Kapat</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'orders' && (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[640px] text-left text-[13px]">
              <thead className="bg-white/[0.04] text-[10px] uppercase tracking-[0.14em] text-ivory/50">
                <tr><th className="px-4 py-3">Müşteri</th><th className="px-4 py-3">Telefon</th><th className="px-4 py-3">Paket</th><th className="px-4 py-3">Not</th><th className="px-4 py-3">Tarih</th><th className="px-4 py-3">Durum</th></tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {orders.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-ivory/50">Sipariş yok.</td></tr>}
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-white/[0.03]">
                    <td className="px-4 py-3 font-semibold">{o.customer_name}</td>
                    <td className="px-4 py-3 text-ivory/70">{o.phone}</td>
                    <td className="px-4 py-3">{o.package_id || '—'}</td>
                    <td className="px-4 py-3 text-[11px] text-ivory/60">{o.note || '—'}</td>
                    <td className="px-4 py-3 text-[11px] text-ivory/50">{new Date(o.created_at).toLocaleDateString('tr-TR')}</td>
                    <td className="px-4 py-3">
                      <select value={o.status} onChange={(e) => updateOrder(o.id, e.target.value)} className="rounded-lg bg-white/10 px-2 py-1 text-[11px] text-ivory">
                        <option value="new">yeni</option><option value="contacted">iletişimde</option><option value="closed">kapandı</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'messages' && (
          <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full min-w-[980px] text-left text-[13px]">
              <thead className="bg-white/[0.04] text-[10px] uppercase tracking-[0.14em] text-ivory/50">
                <tr>
                  <th className="px-4 py-3">Gönderen</th>
                  <th className="px-4 py-3">Konu</th>
                  <th className="px-4 py-3">Mesaj</th>
                  <th className="px-4 py-3">Tarih / IP</th>
                  <th className="px-4 py-3">E-posta</th>
                  <th className="px-4 py-3">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {contactMessages.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-8 text-center text-ivory/50">Henüz iletişim mesajı yok.</td></tr>
                )}
                {contactMessages.map((m) => (
                  <tr key={m.id} className="align-top hover:bg-white/[0.03]">
                    <td className="px-4 py-3">
                      <p className="font-semibold">{m.name || '—'}</p>
                      {m.email && <a href={`mailto:${m.email}`} className="block text-[11px] text-gold-soft hover:underline">{m.email}</a>}
                      {m.phone && <p className="text-[11px] text-ivory/50">{m.phone}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone="gold">{m.subject || 'genel-bilgi'}</Badge>
                    </td>
                    <td className="max-w-[340px] whitespace-pre-wrap break-words px-4 py-3 text-[12px] leading-relaxed text-ivory/80">{m.message || '—'}</td>
                    <td className="px-4 py-3 text-[11px] text-ivory/50">
                      {new Date(m.created_at).toLocaleString('tr-TR')}
                      {m.ip && <span className="mt-0.5 block text-[10px] text-ivory/35">{m.ip}</span>}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={m.mail_status === 'sent' ? 'green' : m.mail_status === 'failed' ? 'rose' : 'sand'}>
                        {m.mail_status === 'sent' ? 'gönderildi' : m.mail_status === 'failed' ? 'iletilemedi' : 'bekliyor'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={m.status || 'new'}
                        onChange={(e) => updateMessage(m.id, e.target.value)}
                        className="rounded-lg bg-white/10 px-2 py-1 text-[11px] text-ivory"
                      >
                        <option value="new">yeni</option>
                        <option value="read">okundu</option>
                        <option value="replied">yanıtlandı</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'site' && (
          <Card className="p-5 text-ink">
            <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-semibold"><Settings className="h-4 w-4" /> Site ve vitrin ayarları</h2>
            <div className={`mb-5 rounded-2xl border p-4 ${settings.maintenance_mode === '1' ? 'border-rose/40 bg-rose/5' : 'border-sand bg-cream/60'}`}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-semibold text-ink">
                    Bakım Modu
                    <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${settings.maintenance_mode === '1' ? 'bg-rose text-white' : 'bg-emerald-100 text-emerald-700'}`}>
                      {settings.maintenance_mode === '1' ? 'AÇIK' : 'KAPALI'}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">Açıkken ziyaretçiler bakım ekranı görür; süper admin paneli etkilenmez.</p>
                </div>
                <Button variant={settings.maintenance_mode === '1' ? 'primary' : 'gold'} onClick={toggleMaintenance}>
                  {settings.maintenance_mode === '1' ? 'Bakım Modunu Kapat' : 'Bakım Modunu Aç'}
                </Button>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {SITE_KEYS.map((f) => (
                <div key={f.key} className={f.type === 'textarea' ? 'md:col-span-2' : ''}>
                  <Label>{f.label}</Label>
                  {f.type === 'textarea'
                    ? <Textarea rows={3} value={settings[f.key] || ''} onChange={(e) => setSettings({ ...settings, [f.key]: e.target.value })} />
                    : <Input value={settings[f.key] || ''} onChange={(e) => setSettings({ ...settings, [f.key]: e.target.value })} />}
                </div>
              ))}
            </div>
            <Button className="mt-4" onClick={saveSettings}>Kaydet</Button>
          </Card>
        )}
      </div>

      <LicenseModal tenant={licenseModal} onClose={() => setLicenseModal(null)} onSaved={() => { setLicenseModal(null); notify('Lisans güncellendi.'); load(); }} />
      <ExtraModal tenant={extraModal} onClose={() => setExtraModal(null)} onSaved={() => { setExtraModal(null); notify('LCV kontenjanı güncellendi.'); load(); }} />
    </div>
  );
}

function LicenseModal({ tenant, onClose, onSaved }: { tenant: SuperTenant | null; onClose: () => void; onSaved: () => void }) {
  const [plan, setPlan] = useState<PlanId>('yearly');
  const [mode, setMode] = useState<'extend' | 'supersede'>('supersede');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (tenant) setPlan((tenant.plan as PlanId) || 'yearly'); }, [tenant]);
  if (!tenant) return null;

  const submit = async () => {
    setBusy(true);
    try { await api.post(`/super/tenants/${tenant.id}/license`, { plan, mode }); onSaved(); }
    finally { setBusy(false); }
  };

  return (
    <Modal open={!!tenant} onClose={onClose} title={`Lisans · ${tenant.name}`}>
      <div className="space-y-3">
        <div><Label>Paket</Label>
          <Select value={plan} onChange={(e) => setPlan(e.target.value as PlanId)}>
            {PLAN_ORDER.map((p) => <option key={p} value={p}>{p} · {PLANS[p].days} gün · {PLANS[p].maxEvents ?? '∞'} davetiye</option>)}
          </Select>
        </div>
        <div><Label>Uygulama</Label>
          <Select value={mode} onChange={(e) => setMode(e.target.value as 'extend' | 'supersede')}>
            <option value="extend">Mevcut bitişe ekle (uzat)</option>
            <option value="supersede">Eski paketi geçersiz kıl, bugünden başlat</option>
          </Select>
        </div>
        <p className="rounded-lg bg-cream px-3 py-2 text-[11px] text-ink-soft">Aynı anda tek aktif lisans geçerli olur; önceki aktif kayıt otomatik “superseded” yapılır.</p>
        <Button full onClick={submit} disabled={busy}>{busy ? '…' : 'Lisansı uygula'}</Button>
      </div>
    </Modal>
  );
}

function ExtraModal({ tenant, onClose, onSaved }: { tenant: SuperTenant | null; onClose: () => void; onSaved: () => void }) {
  const [extra, setExtra] = useState('0');
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (tenant) setExtra(String(tenant.extra_rsvp || 0)); }, [tenant]);
  if (!tenant) return null;

  const submit = async () => {
    setBusy(true);
    try { await api.put(`/super/tenants/${tenant.id}/extra-rsvp`, { extra: Number(extra) || 0 }); onSaved(); }
    finally { setBusy(false); }
  };

  const base = PLANS[(tenant.plan as PlanId)]?.maxRsvp ?? null;

  return (
    <Modal open={!!tenant} onClose={onClose} title={`LCV kontenjanı · ${tenant.name}`}>
      <div className="space-y-3">
        <p className="rounded-lg bg-cream px-3 py-2 text-[11px] text-ink-soft">
          Paket: <b>{tenant.plan || 'yok'}</b> · {base === null ? 'sınırsız' : `${base} kayıt`} · Kullanılan: <b>{tenant.rsvp_count}</b>
        </p>
        <div>
          <Label>Ek katılım kaydı</Label>
          <Input type="number" min={0} value={extra} onChange={(e) => setExtra(e.target.value)} />
          <p className="mt-1 text-[11px] text-muted">Yeni toplam: {base === null ? 'sınırsız' : `${base + (Number(extra) || 0)} kayıt`}</p>
        </div>
        <Button full onClick={submit} disabled={busy}>{busy ? '…' : 'Kaydet'}</Button>
      </div>
    </Modal>
  );
}
