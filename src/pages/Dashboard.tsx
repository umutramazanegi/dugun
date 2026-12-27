import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Camera,
  Check,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Heart,
  LayoutGrid,
  LogOut,
  MapPin,
  Plus,
  QrCode,
  Settings,
  Sparkles,
  Table2,
  Trash2,
  Upload,
  User,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { api, type EventRow, type Guest, type Me, type Memory, type PublicIntroVideo, type PublicIntros, type UpgradeRequest } from '../lib/api';
import { navigate } from '../lib/router';
import { Badge, Button, Card, Input, Label, Modal, Select, Textarea, cn } from '../components/ui';
import { EVENT_TYPE_LABEL, THEMES, themeById } from '../data/themes';
import { PLANS, planDef, PLAN_ORDER, type PlanId } from '../shared/plans';

type Tab = 'events' | 'guests' | 'seating' | 'memories' | 'qr' | 'license' | 'account';

export function Dashboard() {
  const { t } = useI18n();
  const [me, setMe] = useState<Me | null>(null);
  const [events, setEvents] = useState<EventRow[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>('events');
  const [guests, setGuests] = useState<Guest[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [seat, setSeat] = useState<{ tables: { id: string; name: string; capacity: number }[]; guests: Guest[] }>({ tables: [], guests: [] });
  const [qr, setQr] = useState<{ target: string; dataUrl: string } | null>(null);
  const [requests, setRequests] = useState<UpgradeRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [newEvent, setNewEvent] = useState(false);
  const [editing, setEditing] = useState<EventRow | null>(null);
  const [now, setNow] = useState(Date.now());

  const notify = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4000);
  };

  const load = useCallback(async () => {
    try {
      const meRes = await api.get<Me>('/auth/me');
      setMe(meRes);
      if (meRes.mustChangePassword) {
        setEvents([]);
        setActiveId(null);
        setRequests([]);
        return;
      }
      const list = await api.get<EventRow[]>('/events');
      setEvents(list);
      setActiveId((prev) => prev ?? list[0]?.id ?? null);
      setRequests(await api.get<UpgradeRequest[]>('/license/requests').catch(() => []));
    } catch (err) {
      if ((err as { status?: number }).status === 401) navigate('/login');
    } finally {
      setLoading(false);
    }
  }, []);

  const active = useMemo(() => events.find((e) => e.id === activeId) || null, [events, activeId]);

  const loadEventData = useCallback(async () => {
    if (!activeId) return;
    try {
      const [g, m] = await Promise.all([
        api.get<Guest[]>(`/events/${activeId}/guests`),
        api.get<Memory[]>(`/events/${activeId}/memories`).catch(() => []),
      ]);
      setGuests(g);
      setMemories(m);
      if (me?.features.seating) {
        const seatData = await api
          .get<{ tables: { id: string; name: string; capacity: number }[]; guests: Guest[] }>(`/events/${activeId}/seat-map`)
          .catch(() => ({ tables: [], guests: [] }));
        setSeat(seatData);
      }
      const qrData = await api
        .get<{ target: string; dataUrl: string }>(`/events/${activeId}/qr`)
        .catch(() => null);
      setQr(qrData);
    } catch {
      /* keep previous data */
    }
  }, [activeId, me?.features.seating]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { loadEventData(); }, [loadEventData]);

  const vipUntilMs = me?.temp_full_access_until ? new Date(me.temp_full_access_until).getTime() : 0;
  const vipEnded = vipUntilMs > 0 && vipUntilMs <= now;
  useEffect(() => {
    if (!me?.temp_full_access_until) return;
    const id = window.setInterval(() => setNow(Date.now()), 15000);
    return () => window.clearInterval(id);
  }, [me?.temp_full_access_until]);
  useEffect(() => {
    if (vipEnded) void load();
  }, [vipEnded, load]);

  const logout = async () => { await api.post('/auth/logout'); navigate('/login'); };
  const stopImpersonation = async () => {
    try {
      await api.post('/impersonation/stop');
      window.location.href = '/super-admin';
    } catch (err) {
      notify((err as Error).message, 'err');
    }
  };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-ivory text-sm text-muted">{t('common.loading')}</div>;

  if (me?.mustChangePassword) {
    return (
      <ChangePasswordScreen
        username={me.user.username}
        onDone={() => { setMe((prev) => (prev ? { ...prev, mustChangePassword: false } : prev)); void load(); }}
        onLogout={logout}
      />
    );
  }

  const plan = me?.plan || 'trial';
  const basePlan = me?.basePlan || plan;
  const vipRemainingMs = vipUntilMs > now ? vipUntilMs - now : 0;
  const vipActive = vipRemainingMs > 0;
  const vipHours = Math.floor(vipRemainingMs / 3600000);
  const vipMinutes = Math.floor((vipRemainingMs % 3600000) / 60000);
  const displayPlan = vipActive ? basePlan : plan;
  const features = me?.features;
  const theme = themeById(active?.theme);

  const tabs: { id: Tab; label: string; icon: React.ElementType; locked?: boolean }[] = [
    { id: 'events', label: 'Davetiyeler', icon: LayoutGrid },
    { id: 'guests', label: 'Katılım', icon: Users },
    { id: 'seating', label: 'Masa planı', icon: Table2, locked: !features?.seating },
    { id: 'memories', label: 'Anı duvarı', icon: Camera, locked: !features?.memoryWall },
    { id: 'qr', label: 'QR', icon: QrCode },
    { id: 'license', label: 'Lisans', icon: Crown },
    { id: 'account', label: 'Hesap', icon: User },
  ];

  return (
    <div className="min-h-screen bg-ivory">
      {toast && (
        <div className={cn('fixed bottom-6 right-6 z-[80] rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lg', toast.type === 'ok' ? 'bg-ink' : 'bg-rose')}>
          {toast.text}
        </div>
      )}

      {me?.impersonation && (
        <div className="sticky top-0 z-40 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 border-b border-amber-400 bg-amber-100 px-4 py-2.5 text-center text-[12px] font-semibold text-amber-950 shadow-sm">
          <span className="inline-flex items-center gap-1.5">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            Süper Admin olarak <b>{me.impersonation.targetName}</b> hesabını görüntülüyorsunuz.
          </span>
          <button
            type="button"
            onClick={stopImpersonation}
            className="rounded-full bg-amber-900 px-3 py-1.5 text-[11px] font-bold text-amber-50 transition hover:bg-amber-950"
          >
            Süper Admin Paneline Dön
          </button>
        </div>
      )}

      <header className={cn('z-30 border-b border-sand bg-ivory/90 backdrop-blur', !me?.impersonation && 'sticky top-0')}>
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-ivory"><Heart className="h-4 w-4" /></span>
            <div>
              <p className="font-display text-sm font-semibold leading-none text-ink">{me?.tenant?.name || 'Etkinliğim'}</p>
              <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted">
                {t(`plan.${displayPlan}`)} · {me?.license.daysLeft ?? 0} {t('pricing.day')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {vipActive && <Badge tone="gold">VIP Demo</Badge>}
            {me?.license.state === 'expiring' && <Badge tone="amber">Lisans bitiyor</Badge>}
            <LanguageSwitcher />
            <Button variant="ghost" size="sm" onClick={logout}><LogOut className="h-4 w-4" /> {t('common.logout')}</Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {vipActive && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-gold/40 bg-gradient-to-r from-[#fdf3e1] via-[#fbf0d9] to-[#f6e6c8] px-4 py-3 text-[13px] text-[#6b4e22] shadow-[0_1px_3px_rgba(34,28,23,0.05)]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold/20 text-gold">
              <Sparkles className="h-4 w-4" />
            </span>
            <p className="min-w-[220px] flex-1 font-medium leading-relaxed">
              Tüm özellikler sizin için geçici olarak açılmıştır —{' '}
              <span className="whitespace-nowrap font-bold text-ink">Kalan süre: {vipHours} saat {vipMinutes} dk.</span>
            </p>
            <Badge tone="gold">VIP Demo</Badge>
          </div>
        )}
        {me?.license.state === 'expired' && (
          <div className="mb-4 rounded-xl border border-rose/30 bg-[#fbeceb] px-4 py-3 text-sm text-rose">
            Lisans süreniz doldu. Davetiyeleriniz yayında kalmaya devam eder ancak paneli yenilemek için info@polimersoft.com ile iletişime geçin.
          </div>
        )}

        <nav className="mb-6 flex gap-1 overflow-x-auto rounded-xl bg-cream p-1">
          {tabs.map((x) => (
            <button
              key={x.id}
              onClick={() => setTab(x.id)}
              className={cn('flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-[12px] font-semibold transition', tab === x.id ? 'bg-white text-ink shadow-sm' : 'text-ink-soft hover:text-ink')}
            >
              <x.icon className="h-3.5 w-3.5" /> {x.label}
              {x.locked && <span className="text-[9px] text-muted">🔒</span>}
            </button>
          ))}
        </nav>

        {/* Events */}
        {tab === 'events' && (
          <div className="space-y-5 fade-in">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">Davetiyeler</h2>
                <p className="text-[12px] text-muted">
                  {me?.limits.events.used} / {me?.limits.events.max ?? '∞'} aktif davetiye
                </p>
              </div>
              <Button size="sm" onClick={() => setNewEvent(true)} disabled={me?.limits.events.max !== null && me!.limits.events.used >= me!.limits.events.max!}>
                <Plus className="h-4 w-4" /> Yeni davetiye
              </Button>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {events.length === 0 && (
                <Card className="p-8 text-center md:col-span-2">
                  <Heart className="mx-auto h-7 w-7 text-gold" />
                  <p className="mt-3 font-display text-lg text-ink">İlk davetiyenizi oluşturun</p>
                  <p className="mt-1 text-[13px] text-ink-soft">İsimleri girin, tema seçin, linkinizi paylaşın. Gerisi kendiliğinden gelir.</p>
                  <Button className="mt-4" onClick={() => setNewEvent(true)}>Davetiye oluştur</Button>
                </Card>
              )}
              {events.map((e) => {
                const th = themeById(e.theme);
                return (
                  <Card key={e.id} className={cn('overflow-hidden', activeId === e.id && 'ring-2 ring-gold/30')}>
                    <div className="flex">
                      <div className="h-auto w-24 shrink-0" style={{ background: `linear-gradient(160deg, ${th.colors.accent} 0%, ${th.colors.ink} 100%)` }} />
                      <div className="flex-1 p-4">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-display text-lg font-semibold leading-tight text-ink">{e.bride_name} & {e.groom_name}</p>
                            <p className="mt-0.5 text-[11px] text-muted">
                              {EVENT_TYPE_LABEL[e.type] || e.type} · {e.event_at ? new Date(e.event_at).toLocaleDateString('tr-TR') : 'tarih yok'}
                            </p>
                          </div>
                          <Badge tone={e.is_published ? 'green' : 'sand'}>{e.is_published ? 'Yayında' : 'Kapalı'}</Badge>
                        </div>
                        <div className="mt-3 flex gap-3 text-[11px] text-ink-soft">
                          <span><b className="text-ink">{e.rsvp_count ?? 0}</b> kayıt</span>
                          <span><b className="text-ink">{e.attending ?? 0}</b> kişi</span>
                          <span><b className="text-ink">{e.view_count}</b> görüntüleme</span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          <Button size="sm" variant="ghost" onClick={() => { setActiveId(e.id); setTab('guests'); }}>Yönet</Button>
                          <Button size="sm" variant="ghost" onClick={() => setEditing(e)}><Settings className="h-3.5 w-3.5" /> Düzenle</Button>
                          <a href={`/d/${e.slug}`} target="_blank" rel="noreferrer">
                            <Button size="sm" variant="ghost"><ExternalLink className="h-3.5 w-3.5" /> Görüntüle</Button>
                          </a>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>

            {active && (
              <Card className="p-4">
                <p className="text-[10px] uppercase tracking-[0.18em] text-muted">Seçili davetiyenin linki</p>
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <code className="flex-1 truncate rounded-lg bg-cream px-3 py-2 text-[12px]">{`${location.origin}/d/${active.slug}`}</code>
                  <Button size="sm" variant="secondary" onClick={() => { void navigator.clipboard.writeText(`${location.origin}/d/${active.slug}`); notify('Link kopyalandı'); }}>
                    <Copy className="h-3.5 w-3.5" /> Kopyala
                  </Button>
                  {features?.personalLinks && (
                    <Button size="sm" variant="secondary" onClick={() => { void navigator.clipboard.writeText(`${location.origin}/d/${active.slug}?misafir=Ahmet-Bey`); notify('Kişiye özel link örneği kopyalandı'); }}>
                      Kişiye özel link
                    </Button>
                  )}
                </div>
              </Card>
            )}
          </div>
        )}

        {/* Guests */}
        {tab === 'guests' && (
          <div className="space-y-4 fade-in">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">Katılım bildirimleri</h2>
                <p className="text-[12px] text-muted">{active ? `${active.bride_name} & ${active.groom_name}` : 'Davetiye seçin'} · {me?.limits.rsvp.used}/{me?.limits.rsvp.max ?? '∞'}</p>
              </div>
              <div className="flex gap-2">
                {features?.guestExport && active && (
                  <a href={`/api/events/${active.id}/guests.csv`}>
                    <Button size="sm" variant="secondary"><Download className="h-3.5 w-3.5" /> Excel</Button>
                  </a>
                )}
                <Button size="sm" variant="secondary" onClick={async () => {
                  if (!active) return;
                  const name = prompt('Misafir adı');
                  if (!name) return;
                  try { await api.post(`/events/${active.id}/guests`, { name }); await loadEventData(); notify('Misafir eklendi'); } catch (e) { notify((e as Error).message, 'err'); }
                }}><Plus className="h-3.5 w-3.5" /> Misafir</Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {[
                { l: 'Toplam kayıt', v: guests.length },
                { l: 'Katılıyor', v: guests.filter((g) => g.status === 'yes').length },
                { l: 'Kişi sayısı', v: guests.filter((g) => g.status === 'yes').reduce((s, g) => s + g.adults + g.children, 0) },
              ].map((x) => (
                <Card key={x.l} className="p-4">
                  <p className="text-[11px] text-muted">{x.l}</p>
                  <p className="mt-1 font-display text-2xl font-semibold text-ink">{x.v}</p>
                </Card>
              ))}
            </div>

            <Card className="overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[620px] text-left text-[13px]">
                  <thead className="bg-cream/60 text-[10px] uppercase tracking-[0.14em] text-muted">
                    <tr><th className="px-4 py-2.5">Ad</th><th className="px-4 py-2.5">Durum</th><th className="px-4 py-2.5">Kişi</th><th className="px-4 py-2.5">Masa</th><th className="px-4 py-2.5">Not</th><th className="px-4 py-2.5"></th></tr>
                  </thead>
                  <tbody className="divide-y divide-sand/60">
                    {guests.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-[12px] text-muted">Henüz katılım bildirimi yok.</td></tr>}
                    {guests.map((g) => (
                      <tr key={g.id} className="hover:bg-cream/40">
                        <td className="px-4 py-2.5 font-medium text-ink">{g.name}<div className="text-[10px] text-muted">{g.phone || ''}</div></td>
                        <td className="px-4 py-2.5">
                          <Badge tone={g.status === 'yes' ? 'green' : g.status === 'no' ? 'rose' : g.status === 'maybe' ? 'amber' : 'sand'}>
                            {g.status === 'yes' ? 'Katılıyor' : g.status === 'no' ? 'Katılmıyor' : g.status === 'maybe' ? 'Belirsiz' : 'Davetli'}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 text-ink-soft">{g.adults + g.children > 0 ? `${g.adults}+${g.children}` : '—'}</td>
                        <td className="px-4 py-2.5">
                          <Input
                            defaultValue={g.table_no || ''}
                            onBlur={async (ev) => {
                              if (ev.target.value === (g.table_no || '')) return;
                              await api.put(`/guests/${g.id}`, { table_no: ev.target.value });
                              notify('Masa güncellendi');
                            }}
                            placeholder="—"
                            className="!w-20 !px-2 !py-1 text-center text-[12px]"
                          />
                        </td>
                        <td className="max-w-[200px] px-4 py-2.5 text-[12px] text-muted">{g.note || '—'}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button onClick={async () => { await api.del(`/guests/${g.id}`); await loadEventData(); }} className="rounded p-1 text-rose hover:bg-[#fbeceb]"><Trash2 className="h-4 w-4" /></button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        )}

        {/* Seating */}
        {tab === 'seating' && (
          <div className="space-y-4 fade-in">
            <h2 className="font-display text-xl font-semibold text-ink">Masa planı</h2>
            {!features?.seating ? (
              <Card className="p-6 text-center text-[13px] text-ink-soft">Masa planı paketinizde kapalı. Yükseltmek için lisans talebi bırakın.</Card>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" variant="secondary" onClick={async () => {
                    if (!active) return;
                    const name = prompt('Masa adı (örn. Masa 1)');
                    if (!name) return;
                    await api.post(`/events/${active.id}/tables`, { name, capacity: 10 });
                    await loadEventData();
                  }}><Plus className="h-3.5 w-3.5" /> Masa ekle</Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {seat.tables.length === 0 && <Card className="p-6 text-[13px] text-muted">Henüz masa oluşturulmadı.</Card>}
                  {seat.tables.map((tb) => {
                    const assigned = guests.filter((g) => g.table_no === tb.name);
                    const people = assigned.reduce((s, g) => s + g.adults + g.children, 0);
                    return (
                      <Card key={tb.id} className="p-4">
                        <div className="flex items-center justify-between">
                          <p className="font-display text-[15px] font-semibold text-ink">{tb.name}</p>
                          <Badge tone={people > tb.capacity ? 'rose' : 'green'}>{people}/{tb.capacity}</Badge>
                        </div>
                        <ul className="mt-2 space-y-1 text-[12px] text-ink-soft">
                          {assigned.length === 0 && <li className="text-muted">Boş</li>}
                          {assigned.map((g) => <li key={g.id}>{g.name}</li>)}
                        </ul>
                        <button onClick={async () => { await api.del(`/tables/${tb.id}`); await loadEventData(); }} className="mt-2 text-[11px] text-rose">Masayı sil</button>
                      </Card>
                    );
                  })}
                </div>
                <p className="text-[11px] text-muted">Misafirin masasını “Katılım” sekmesindeki masa alanından yazabilirsiniz.</p>
              </>
            )}
          </div>
        )}

        {/* Memories */}
        {tab === 'memories' && (
          <div className="space-y-4 fade-in">
            <h2 className="font-display text-xl font-semibold text-ink">Anı duvarı</h2>
            {!features?.memoryWall ? (
              <Card className="p-6 text-center text-[13px] text-ink-soft">Anı duvarı 3 aylık ve üzeri paketlerde açılır.</Card>
            ) : (
              <>
                <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="text-[12px] font-semibold text-ink">Onay modu</p>
                    <p className="text-[11px] text-muted">Açıkken misafir fotoğrafları sizin onayınızdan sonra yayınlanır.</p>
                  </div>
                  <label className="flex items-center gap-2 text-[12px]">
                    <input
                      type="checkbox"
                      checked={Boolean(active?.memory_approved)}
                      onChange={async (e) => {
                        if (!active) return;
                        await api.put(`/events/${active.id}`, { memory_approved: e.target.checked });
                        await load();
                      }}
                      className="h-4 w-4 rounded border-sand accent-[#c2a173]"
                    />
                    Onay istensin
                  </label>
                </Card>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {memories.length === 0 && <Card className="col-span-full p-8 text-center text-[13px] text-muted">Henüz misafir fotoğrafı yok.</Card>}
                  {memories.map((m) => (
                    <Card key={m.id} className="overflow-hidden">
                      {m.type === 'video' ? (
                        <video src={m.url} controls className="h-32 w-full object-cover" />
                      ) : m.type === 'image' ? (
                        <img src={m.url} alt="" className="h-32 w-full object-cover" />
                      ) : (
                        <div className="flex h-32 items-center bg-cream px-3 text-[11px] italic text-ink-soft">{m.message}</div>
                      )}
                      <div className="p-2.5">
                        <p className="text-[11px] font-semibold text-ink">{m.guest_name || 'Misafir'}</p>
                        {m.type !== 'text' && m.message && <p className="line-clamp-2 text-[10px] text-muted">{m.message}</p>}
                        <div className="mt-2 flex items-center justify-between">
                          <Badge tone={m.status === 'approved' ? 'green' : m.status === 'rejected' ? 'rose' : 'amber'}>
                            {m.status === 'approved' ? 'Yayında' : m.status === 'rejected' ? 'Reddedildi' : 'Onay bekliyor'}
                          </Badge>
                          <div className="flex gap-1">
                            {m.status !== 'approved' && (
                              <button onClick={async () => { await api.put(`/memories/${m.id}`, { status: 'approved' }); await loadEventData(); }} className="rounded p-1 text-[#5b7a4b] hover:bg-[#eaf1e2]"><Check className="h-3.5 w-3.5" /></button>
                            )}
                            <button onClick={async () => { await api.del(`/memories/${m.id}`); await loadEventData(); }} className="rounded p-1 text-rose hover:bg-[#fbeceb]"><Trash2 className="h-3.5 w-3.5" /></button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* QR */}
        {tab === 'qr' && (
          <div className="fade-in">
            <h2 className="mb-4 font-display text-xl font-semibold text-ink">Masa QR kodu</h2>
            {qr ? (
              <Card className="p-6 text-center">
                <img src={qr.dataUrl} alt="QR" className="mx-auto h-56 w-56 rounded-xl border border-sand" />
                <p className="mt-4 text-[12px] text-ink-soft">Bu kodu masalara yerleştirin; misafir okutunca anı duvarı açılır.</p>
                <code className="mt-2 block truncate text-[10px] text-muted">{qr.target}</code>
                <a href={qr.dataUrl} download="qr.png" className="mt-4 inline-block">
                  <Button size="sm" variant="secondary"><Download className="h-3.5 w-3.5" /> QR indir</Button>
                </a>
              </Card>
            ) : (
              <Card className="p-6 text-[13px] text-muted">QR oluşturulamadı.</Card>
            )}
          </div>
        )}

        {/* License */}
        {tab === 'license' && me && (
          <div className="space-y-4 fade-in">
            <Card className="p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-cream text-gold"><Crown className="h-5 w-5" /></span>
                <div>
                  <p className="flex flex-wrap items-center gap-2 font-display text-lg font-semibold text-ink">
                    {t(`plan.${displayPlan}`)}
                    {vipActive && <Badge tone="gold">VIP Demo Aktif</Badge>}
                  </p>
                  <p className="text-[11px] text-muted">
                    {me.license.license?.plan ? `${me.license.daysLeft} gün kaldı · ${new Date(me.license.license.end_date).toLocaleDateString('tr-TR')}` : 'Aktif lisans yok'}
                  </p>
                  {vipActive && (
                    <p className="mt-1 text-[11px] font-medium text-[#8a6a3d]">
                      Tüm özellikler geçici olarak açık · Kalan süre: {vipHours} saat {vipMinutes} dk.
                    </p>
                  )}
                </div>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                {[
                  { l: 'Davetiye', u: me.limits.events.used, m: me.limits.events.max },
                  { l: 'Katılım kaydı', u: me.limits.rsvp.used, m: me.limits.rsvp.max },
                  { l: 'Anı dosyası', u: me.limits.media.used, m: me.limits.media.max },
                ].map((x) => (
                  <div key={x.l} className="rounded-xl bg-cream/60 px-3 py-2.5">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-muted">{x.l}</p>
                    <p className="mt-0.5 text-[13px] font-semibold text-ink">{x.u} / {x.m ?? '∞'}</p>
                  </div>
                ))}
              </div>
            </Card>

            <UpgradeBox plan={plan} requests={requests} onSent={load} notify={notify} />
          </div>
        )}

        {/* Account */}
        {tab === 'account' && me && (
          <div className="space-y-4 fade-in">
            <Card className="p-5">
              <h2 className="font-display text-xl font-semibold text-ink">Hesap ve üyelik</h2>
              <p className="mt-1 text-[12px] text-ink-soft">
                Mevcut paketiniz: <b>{t(`plan.${plan}`)}</b>
                {me.license.license?.end_date ? ` · Bitiş: ${new Date(me.license.license.end_date).toLocaleDateString('tr-TR')}` : ''}
                {me.license.daysLeft !== null && me.license.daysLeft !== undefined ? ` · Kalan: ${me.license.daysLeft} gün` : ''}
              </p>
              <p className="mt-1 text-[12px] text-muted">Paketinizi yükseltmek veya düşürmek için aşağıdan talep gönderebilirsiniz.</p>
            </Card>

            <UpgradeBox plan={plan} requests={requests} onSent={load} notify={notify} />

            <AccountDangerZone role={me.user.role} notify={notify} />
          </div>
        )}
      </div>

      <NewEventModal open={newEvent} onClose={() => setNewEvent(false)} onSaved={async () => { setNewEvent(false); await load(); notify('Davetiye oluşturuldu.'); }} onError={(m) => notify(m, 'err')} />
      <EditEventModal event={editing} me={me} onClose={() => setEditing(null)} onSaved={async () => { setEditing(null); await load(); notify('Davetiye güncellendi.'); }} onError={(m) => notify(m, 'err')} />
    </div>
  );
}

function useIntroOptions() {
  const [intros, setIntros] = useState<PublicIntroVideo[]>([]);
  useEffect(() => {
    api.get<PublicIntros>('/public/intros').then((res) => setIntros(res.videos)).catch(() => setIntros([]));
  }, []);
  return intros;
}

function IntroSelect({ value, onChange, intros }: { value: string; onChange: (v: string) => void; intros: PublicIntroVideo[] }) {
  return (
    <div>
      <Label>Açılış animasyonu (video intro)</Label>
      <Select value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Varsayılan açılış</option>
        <option value="__none__">Açılış animasyonu gösterme</option>
        {intros.map((v) => (
          <option key={v.slug} value={v.slug}>{v.title}{v.category_name ? ` · ${v.category_name}` : ''}</option>
        ))}
      </Select>
    </div>
  );
}

function NewEventModal({ open, onClose, onSaved, onError }: { open: boolean; onClose: () => void; onSaved: () => void; onError: (m: string) => void }) {
  const intros = useIntroOptions();
  const [f, setF] = useState(() => {
    let intro = '';
    try { intro = window.localStorage.getItem('ps:intro') || ''; } catch { intro = ''; }
    return { type: 'dugun', bride_name: '', groom_name: '', event_at: '', venue_name: '', venue_address: '', theme: 'klasik', intro_video: intro };
  });
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/events', f);
      try { window.localStorage.removeItem('ps:intro'); } catch { /* yoksay */ }
      onSaved();
    } catch (err) { onError((err as Error).message); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Yeni davetiye">
      <form onSubmit={submit} className="space-y-3">
        <div>
          <Label>Etkinlik türü</Label>
          <Select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            {Object.entries(EVENT_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Gelin</Label><Input required value={f.bride_name} onChange={(e) => setF({ ...f, bride_name: e.target.value })} /></div>
          <div><Label>Damat</Label><Input required value={f.groom_name} onChange={(e) => setF({ ...f, groom_name: e.target.value })} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label>Tarih / saat</Label><Input type="datetime-local" value={f.event_at} onChange={(e) => setF({ ...f, event_at: e.target.value })} /></div>
          <div>
            <Label>Tema</Label>
            <Select value={f.theme} onChange={(e) => setF({ ...f, theme: e.target.value })}>
              {THEMES.map((t) => <option key={t.id} value={t.id}>{t.name}{t.premium ? ' · premium' : ''}</option>)}
            </Select>
          </div>
        </div>
        <IntroSelect value={f.intro_video} onChange={(v) => setF({ ...f, intro_video: v })} intros={intros} />
        <div><Label>Mekân</Label><Input value={f.venue_name} onChange={(e) => setF({ ...f, venue_name: e.target.value })} placeholder="Boğaz Garden" /></div>
        <div><Label>Adres</Label><Input value={f.venue_address} onChange={(e) => setF({ ...f, venue_address: e.target.value })} placeholder="Beşiktaş / İstanbul" /></div>
        <Button type="submit" full>Oluştur</Button>
      </form>
    </Modal>
  );
}

function EditEventModal({ event, me, onClose, onSaved, onError }: { event: EventRow | null; me: Me | null; onClose: () => void; onSaved: () => void; onError: (m: string) => void }) {
  const intros = useIntroOptions();
  const [f, setF] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (!event) return;
    setF({
      intro_video: event.intro_video || '',
      type: event.type, bride_name: event.bride_name || '', groom_name: event.groom_name || '',
      bride_parents: event.bride_parents || '', groom_parents: event.groom_parents || '',
      event_at: event.event_at ? event.event_at.slice(0, 16) : '', venue_name: event.venue_name || '',
      venue_address: event.venue_address || '', map_url: event.map_url || '', kina_at: event.kina_at ? event.kina_at.slice(0, 16) : '',
      kina_venue: event.kina_venue || '', theme: event.theme, hero_photo: event.hero_photo || '',
      audio_url: event.audio_url || '', invitation_text: event.invitation_text || '', story: event.story || '',
      show_countdown: Boolean(event.show_countdown), show_gift: Boolean(event.show_gift),
      iban: event.iban || '', iban_holder: event.iban_holder || '',
      allow_memory_wall: Boolean(event.allow_memory_wall), is_published: Boolean(event.is_published),
    });
  }, [event]);

  if (!event) return null;
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setF((p) => ({ ...p, [k]: e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value }));

  const save = async () => {
    try {
      await api.put(`/events/${event.id}`, f);
      onSaved();
    } catch (err) { onError((err as Error).message); }
  };

  return (
    <Modal open={!!event} onClose={onClose} title="Davetiyeyi düzenle" wide>
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Tür</Label><Select value={String(f.type)} onChange={set('type')}>{Object.entries(EVENT_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select></div>
          <div>
            <Label>Tema</Label>
            <Select value={String(f.theme)} onChange={set('theme')}>
              {THEMES.map((t, i) => <option key={t.id} value={t.id} disabled={t.premium && i >= (me?.themeCount ?? 2)}>{t.name}{t.premium ? ' · premium' : ''}</option>)}
            </Select>
          </div>
          <div><Label>Gelin</Label><Input value={String(f.bride_name)} onChange={set('bride_name')} /></div>
          <div><Label>Damat</Label><Input value={String(f.groom_name)} onChange={set('groom_name')} /></div>
          <div><Label>Gelin ailesi</Label><Input value={String(f.bride_parents)} onChange={set('bride_parents')} /></div>
          <div><Label>Damat ailesi</Label><Input value={String(f.groom_parents)} onChange={set('groom_parents')} /></div>
          <div className="sm:col-span-2"><IntroSelect value={String(f.intro_video || '')} onChange={(v) => setF((p) => ({ ...p, intro_video: v }))} intros={intros} /></div>
          <div><Label>Tarih / saat</Label><Input type="datetime-local" value={String(f.event_at)} onChange={set('event_at')} /></div>
          <div><Label>Mekân</Label><Input value={String(f.venue_name)} onChange={set('venue_name')} /></div>
          <div className="sm:col-span-2"><Label>Adres</Label><Input value={String(f.venue_address)} onChange={set('venue_address')} /></div>
          <div className="sm:col-span-2"><Label>Harita linki (Google/Yandex)</Label><Input value={String(f.map_url)} onChange={set('map_url')} placeholder="https://maps.app.goo.gl/..." /></div>
          <div><Label>Kına tarihi</Label><Input type="datetime-local" value={String(f.kina_at)} onChange={set('kina_at')} /></div>
          <div><Label>Kına mekânı</Label><Input value={String(f.kina_venue)} onChange={set('kina_venue')} /></div>
          <div className="sm:col-span-2"><Label>Kapak fotoğrafı (URL)</Label><Input value={String(f.hero_photo)} onChange={set('hero_photo')} placeholder="/covers/couple-laughing.jpg" /></div>
          <div className="sm:col-span-2"><Label>Davet metni</Label><Textarea rows={2} value={String(f.invitation_text)} onChange={set('invitation_text')} /></div>
          <div className="sm:col-span-2"><Label>Hikâyeniz</Label><Textarea rows={3} value={String(f.story)} onChange={set('story')} /></div>
          <div className="sm:col-span-2"><Label>Arka plan müziği (mp3 URL)</Label><Input value={String(f.audio_url)} onChange={set('audio_url')} placeholder="https://.../sarki.mp3" /></div>
          <div><Label>IBAN</Label><Input value={String(f.iban)} onChange={set('iban')} /></div>
          <div><Label>IBAN sahibi</Label><Input value={String(f.iban_holder)} onChange={set('iban_holder')} /></div>
        </div>

        <div className="grid gap-2 rounded-xl bg-cream/60 p-3 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={Boolean(f.show_countdown)} onChange={set('show_countdown')} className="h-4 w-4 accent-[#c2a173]" /> Geri sayım göster</label>
          <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={Boolean(f.show_gift)} onChange={set('show_gift')} className="h-4 w-4 accent-[#c2a173]" /> Takı / IBAN alanı</label>
          <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={Boolean(f.allow_memory_wall)} onChange={set('allow_memory_wall')} className="h-4 w-4 accent-[#c2a173]" /> Anı duvarı</label>
          <label className="flex items-center gap-2 text-[12px]"><input type="checkbox" checked={Boolean(f.is_published)} onChange={set('is_published')} className="h-4 w-4 accent-[#c2a173]" /> Yayında</label>
        </div>

        <Button full onClick={save}>Kaydet</Button>
      </div>
    </Modal>
  );
}

const PLAN_LABELS: Record<string, string> = {
  trial: 'Deneme',
  monthly: 'Aylık',
  quarterly: '3 Aylık',
  semiannual: '6 Aylık',
  yearly: 'Yıllık',
};

function UpgradeBox({ plan, requests, onSent, notify }: { plan: string; requests: UpgradeRequest[]; onSent: () => void; notify: (m: string, t?: 'ok' | 'err') => void }) {
  const [target, setTarget] = useState<PlanId>('quarterly');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const pending = requests.find((r) => r.status === 'pending');
  const planLabel = (id: string) => PLAN_LABELS[id] || id;
  const rank = (id: string) => PLAN_ORDER.indexOf(id as PlanId);
  const direction = rank(target) > rank(plan) ? 'upgrade' : rank(target) < rank(plan) ? 'downgrade' : 'same';

  const send = async () => {
    setBusy(true);
    try {
      await api.post('/license/request', { plan: target, note });
      notify(direction === 'downgrade' ? 'Düşürme talebiniz alındı. Ekibimiz sizinle iletişime geçecek.' : 'Yükseltme talebiniz alındı. Ekibimiz sizinle iletişime geçecek.');
      setNote('');
      onSent();
    } catch (err) { notify((err as Error).message, 'err'); } finally { setBusy(false); }
  };

  const cancel = async () => {
    try {
      await api.del('/license/request');
      notify('Talep iptal edildi.');
      onSent();
    } catch (err) { notify((err as Error).message, 'err'); }
  };

  return (
    <Card className="p-5">
      <h3 className="font-display text-lg font-semibold text-ink">Paket değişikliği talebi</h3>
      <p className="mt-1 text-[12px] text-ink-soft">Paketinizi yükseltmek veya düşürmek için talep bırakın; onaydan sonra lisansınız güncellenir. Şu an: <b>{planLabel(plan)}</b>.</p>
      {pending ? (
        <div className="mt-3 rounded-xl border border-amber-300/60 bg-[#fbf0d9] p-3">
          <p className="flex flex-wrap items-center gap-2 text-[12px] font-semibold text-[#8a6a1f]">
            Talebiniz alındı: {planLabel(pending.requested_plan)}
            <Badge tone={pending.request_type === 'downgrade' ? 'sand' : 'gold'}>{pending.request_type === 'downgrade' ? 'Düşürme' : 'Yükseltme'}</Badge>
          </p>
          <p className="mt-0.5 text-[11px] text-[#8a6a1f]/80">Durum: {pending.status === 'pending' ? 'İnceleniyor' : pending.status}</p>
          {pending.note && <p className="mt-0.5 text-[11px] text-[#8a6a1f]/80">Notunuz: {pending.note}</p>}
          <button onClick={cancel} className="mt-2 text-[11px] font-semibold text-[#8a6a1f] underline">Talebi iptal et</button>
        </div>
      ) : (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <div>
            <Label>{direction === 'downgrade' ? 'Düşürmek' : 'Yükseltmek'} istediğiniz paket</Label>
            <Select value={target} onChange={(e) => setTarget(e.target.value as PlanId)}>
              {PLAN_ORDER.filter((p) => p !== 'trial').map((p) => (
                <option key={p} value={p} disabled={p === plan}>
                  {planLabel(p)} · {PLANS[p].days} gün · {PLANS[p].maxEvents ?? '∞'} davetiye{p === plan ? ' (mevcut)' : ''}
                </option>
              ))}
            </Select>
            {direction !== 'same' && (
              <p className="mt-1 text-[11px] text-muted">Bu talep <b>{direction === 'upgrade' ? 'yükseltme' : 'düşürme'}</b> olarak yönetim paneline iletilir.</p>
            )}
          </div>
          <div>
            <Label>Not</Label>
            <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Fatura bilgisi, ihtiyaç…" />
          </div>
          <div className="sm:col-span-2">
            <Button full onClick={send} disabled={busy || direction === 'same'}>
              {busy ? '…' : direction === 'downgrade' ? 'Düşürme talebi gönder' : 'Yükseltme talebi gönder'}
            </Button>
          </div>
        </div>
      )}

      {requests.length > 0 && (
        <div className="mt-4">
          <p className="text-[10px] uppercase tracking-[0.14em] text-muted">Talep geçmişi</p>
          <ul className="mt-1 divide-y divide-sand/60 text-[11px]">
            {requests.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-1.5">
                <span className="text-ink-soft">{planLabel(r.requested_plan)} ({r.request_type === 'downgrade' ? 'düşürme' : 'yükseltme'})</span>
                <span className="flex items-center gap-2">
                  <Badge tone={r.status === 'pending' ? 'amber' : r.status === 'contacted' ? 'gold' : 'sand'}>
                    {r.status === 'pending' ? 'İnceleniyor' : r.status === 'contacted' ? 'İletişimde' : 'Kapatıldı'}
                  </Badge>
                  <span className="text-muted">{new Date(r.created_at).toLocaleDateString('tr-TR')}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}

function AccountDangerZone({ role, notify }: { role?: string; notify: (m: string, t?: 'ok' | 'err') => void }) {
  const [open, setOpen] = useState(false);
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);

  if (role && role !== 'owner') {
    return (
      <Card className="p-5">
        <h3 className="font-display text-lg font-semibold text-ink">Üyeliği sonlandırma</h3>
        <p className="mt-1 text-[12px] text-muted">Hesabı yalnızca hesap sahibi sonlandırabilir.</p>
      </Card>
    );
  }

  const terminate = async () => {
    setBusy(true);
    try {
      await api.del('/account', { confirm: true });
      navigate('/login');
    } catch (err) {
      notify((err as Error).message, 'err');
      setBusy(false);
    }
  };

  return (
    <Card className="border-rose/30 p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose/10 text-rose"><AlertTriangle className="h-5 w-5" /></span>
        <div className="flex-1">
          <h3 className="font-display text-lg font-semibold text-rose">Üyeliğimi sonlandır</h3>
          <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
            Bu işlem hesabınızı ve tüm verilerinizi (davetiyeler, katılım kayıtları, masa planı, anı duvarı fotoğrafları ve lisansınız) kalıcı olarak siler. Silinen hesap ve veriler geri getirilemez.
          </p>
          <Button variant="danger" size="sm" className="mt-3" onClick={() => { setAck(false); setOpen(true); }}>
            <Trash2 className="h-4 w-4" /> Üyeliğimi sonlandır
          </Button>
        </div>
      </div>

      <Modal open={open} onClose={() => !busy && setOpen(false)} title="Üyeliğinizi sonlandırmak üzeresiniz">
        <div className="space-y-4">
          <div className="rounded-xl border border-rose/30 bg-rose/5 p-4 text-sm text-ink">
            <p className="font-semibold text-rose">Bu işlem geri alınamaz.</p>
            <p className="mt-1 text-[12px] leading-relaxed text-ink-soft">
              Hesabınız, davetiyeleriniz, misafir kayıtlarınız, anı duvarı medyanız ve tüm kayıtlarınız kalıcı olarak silinecek. Onayladığınızda oturumunuz kapanacak ve bir daha bu hesapla giriş yapamayacaksınız.
            </p>
          </div>
          <label className="flex items-start gap-2 text-[12px] leading-relaxed text-ink-soft">
            <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-sand accent-[#c2a173]" />
            <span>Hesabımın ve verilerimin kalıcı olarak silineceğini, bu işlemin geri dönüşü olmadığını anlıyorum.</span>
          </label>
          <div className="flex gap-2">
            <Button variant="secondary" full onClick={() => setOpen(false)} disabled={busy}>Vazgeç</Button>
            <Button variant="danger" full onClick={terminate} disabled={!ack || busy}>
              {busy ? 'Siliniyor…' : 'Onayla ve hesabımı sil'}
            </Button>
          </div>
        </div>
      </Modal>
    </Card>
  );
}

function ChangePasswordScreen({ username, onDone, onLogout }: { username: string; onDone: () => void; onLogout: () => void }) {
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (pw.length < 8) { setErr('Yeni şifre en az 8 karakter olmalı.'); return; }
    if (pw !== pw2) { setErr('Şifreler eşleşmiyor.'); return; }
    setBusy(true);
    try {
      await api.post('/auth/change-password', { newPassword: pw });
      onDone();
    } catch (error) {
      setErr((error as Error).message || 'Şifre değiştirilemedi.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ivory px-4 py-10">
      <Card className="w-full max-w-md p-6 sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Yeni Şifreni Belirle</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
          Merhaba <b>{username}</b>, hesabına geçici bir şifreyle giriş yaptın. Güvenliğin için devam etmeden önce yeni bir şifre belirlemen gerekiyor.
        </p>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <div>
            <Label>Yeni şifre</Label>
            <Input
              type="password"
              autoComplete="new-password"
              value={pw}
              onChange={(e) => setPw(e.target.value)}
              placeholder="En az 8 karakter"
              autoFocus
            />
          </div>
          <div>
            <Label>Yeni şifre (tekrar)</Label>
            <Input
              type="password"
              autoComplete="new-password"
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
              placeholder="Şifreyi tekrar yazın"
            />
          </div>
          {err && <p className="rounded-lg border border-rose/30 bg-rose/5 px-3 py-2 text-[12px] text-rose">{err}</p>}
          <Button type="submit" full disabled={busy || !pw || !pw2}>
            {busy ? 'Kaydediliyor…' : 'Şifremi Belirle ve Devam Et'}
          </Button>
        </form>
        <button type="button" onClick={onLogout} className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted hover:text-ink">
          <LogOut className="h-3.5 w-3.5" /> Çıkış yap
        </button>
      </Card>
    </div>
  );
}
