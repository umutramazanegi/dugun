import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  CalendarPlus,
  Camera,
  Check,
  ChevronDown,
  Crown,
  Gift,
  Globe2,
  Heart,
  Languages,
  LayoutGrid,
  Mail,
  MapPin,
  MessageCircle,
  Music2,
  Palette,
  QrCode,
  ShieldCheck,
  Sparkles,
  Table2,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { navigate } from '../lib/router';
import { api, type PublicSite, type ThemeMeta } from '../lib/api';
import { PLANS, PLAN_ORDER, type PlanDef, type PlanId } from '../shared/plans';
import { THEMES } from '../data/themes';
import { Badge, Button, SectionTitle, cn } from '../components/ui';
import { IntroShowcase } from '../components/IntroShowcase';

const MODULES = [
  { icon: QrCode, title: 'LCV / Katılım bildirimi', desc: 'Misafir tek dokunuşla "geliyorum" der, kaç kişi geleceğini ve notunu bırakır. Panelde canlı sayaç.', tag: 'Planlama' },
  { icon: Table2, title: 'Masa planı', desc: 'Kim hangi masada? Sürükleyip atayın; yetişkin ve çocuk sayısı ayrı takip edilir.', tag: 'Organizasyon' },
  { icon: Camera, title: 'QR anı duvarı', desc: 'Masalara koyduğunuz QR kodu okutan misafir, uygulama indirmeden fotoğraf ve video yükler.', tag: 'Anı' },
  { icon: MapPin, title: 'Harita & takvim', desc: 'Salon konumu tek dokunuşla navigasyonda açılır; davetli etkinliği telefon takvimine ekler.', tag: 'Konfor' },
  { icon: Music2, title: 'Arka plan müziği', desc: 'Davetiyenin kendi şarkısı olsun. Zarf açıldığında müzik yumuşakça başlar.', tag: 'Atmosfer' },
  { icon: Languages, title: 'Çok dilli davetiye', desc: 'Yurt dışındaki misafirler için TR/EN/AR/DE/RU arasında geçiş; Arapça sağdan sola düzgün akar.', tag: 'Erişim' },
  { icon: Palette, title: '10 tasarım teması', desc: 'Klasikten altın varağa, bohemden gece mavisine. Renk ve yazı tipini kendiniz ayarlayın.', tag: 'Tasarım' },
  { icon: MessageCircle, title: 'Kişiye özel WhatsApp linki', desc: 'Her davetliye adı yazılmış link: "Sayın Ahmet Bey". Tek dokunuşla WhatsApp\'tan gönderin.', tag: 'Davet' },
  { icon: Gift, title: 'Takı & IBAN kartı', desc: 'Uzaktan katılamayanlar için isteğe bağlı, zarif bir hediye alanı. Tek dokunuşla kopyalanır.', tag: 'İncelik' },
];

const STEPS = [
  { n: '01', title: 'Hesabınızı açın', desc: 'İki dakika sürer. Deneme için kart istemiyoruz.' },
  { n: '02', title: 'Davetiyenizi tasarlayın', desc: 'Tema seçin, isimleri ve mekânı girin, fotoğraflarınızı yükleyin.' },
  { n: '03', title: 'Linki paylaşın', desc: 'WhatsApp\'tan gönderin, QR kodu masalara koyun. Katılımlar anında panele düşer.' },
];

const FAQ = [
  { q: 'Misafirlerim uygulama indirmek zorunda mı?', a: 'Hayır. Davetiye bir web sayfası; linke dokunan herkes tarayıcısında açar. Anı duvarına fotoğraf yüklemek için de uygulama gerekmez.' },
  { q: 'Katılım bildirimini nasıl topluyorum?', a: 'Davetiyenin içindeki formdan. Misafir "geliyorum, 2 kişi" der; sayı panelinizde anlık güncellenir. Excel olarak indirebilirsiniz.' },
  { q: 'Anı duvarına yüklenen fotoğrafları kontrol edebilir miyim?', a: 'Evet. İsterseniz onay modunu açın; hiçbir fotoğraf sizin onayınız olmadan duvarda görünmez. İstenmeyen içeriği tek tıkla silebilirsiniz.' },
  { q: 'Davetiyeyi düğünden sonra kapatabiliyor muyum?', a: 'Evet, yayından kaldırma tek tıkla. Anılar ve katılım listesi arşivde kalır.' },
  { q: 'Düğün salonu işletiyorum, çoklu müşteri yönetebilir miyim?', a: '6 aylık ve yıllık paketlerde evet. Her müşteri için ayrı davetiye, ayrı LCV listesi; isterseniz markanızı gizleyen white-label sunum.' },
  { q: 'Ödeme ve yükseltme nasıl işliyor?', a: 'Panelden talep bırakırsınız, ekibimiz sizinle iletişime geçer. Ödeme onaylandığında lisans anında güncellenir.' },
];

const FEATURE_ROWS: { key: keyof PlanDef['features'] | 'events' | 'rsvp' | 'themes' | 'media'; label: string }[] = [
  { key: 'events', label: 'Aktif davetiye' },
  { key: 'rsvp', label: 'Katılım kaydı' },
  { key: 'themes', label: 'Tema' },
  { key: 'countdown', label: 'Geri sayım & harita' },
  { key: 'music', label: 'Arka plan müziği' },
  { key: 'personalLinks', label: 'Kişiye özel WhatsApp linki' },
  { key: 'memoryWall', label: 'QR anı duvarı' },
  { key: 'seating', label: 'Masa planı' },
  { key: 'multiLanguage', label: 'Çok dilli davetiye' },
  { key: 'guestExport', label: 'Excel davetli listesi' },
  { key: 'giftBox', label: 'Takı & IBAN kartı' },
  { key: 'multiEvent', label: 'Çoklu etkinlik' },
  { key: 'whiteLabel', label: 'White-label sunum' },
  { key: 'teamMembers', label: 'Çoklu personel' },
  { key: 'prioritySupport', label: 'Öncelikli destek' },
];

function waLink(number: string, planName: string) {
  const text = `Merhaba, Polimersoft Dijital Düğün Davetiyesi sistemi için ${planName} paketi hakkında bilgi almak ve lisans satın almak istiyorum.`;
  return `https://wa.me/${(number || '').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}

function planCell(plan: PlanDef, row: (typeof FEATURE_ROWS)[number]) {
  if (row.key === 'events') return plan.maxEvents === null ? 'Sınırsız' : String(plan.maxEvents);
  if (row.key === 'rsvp') return plan.maxRsvp === null ? 'Sınırsız' : String(plan.maxRsvp);
  if (row.key === 'themes') return String(plan.themeCount);
  if (row.key === 'media') return plan.maxMedia === null ? 'Sınırsız' : plan.maxMedia === 0 ? '—' : String(plan.maxMedia);
  const v = plan.features[row.key as keyof PlanDef['features']];
  return v ? 'yes' : 'no';
}

function Cell({ value }: { value: string }) {
  if (value === 'yes') return <Check className="mx-auto h-4 w-4 text-[#5b7a4b]" />;
  if (value === 'no') return <X className="mx-auto h-3.5 w-3.5 text-[#c9b7a5]" />;
  return <span className="text-[12px] font-semibold text-ink">{value}</span>;
}

/** Small interactive invitation card used in the hero. */
function HeroInvitation() {
  const [opened, setOpened] = useState(false);
  const [rsvp, setRsvp] = useState<'yes' | 'no' | null>(null);
  const [left, setLeft] = useState({ d: 42, h: 6, m: 12, s: 30 });

  useEffect(() => {
    const id = setInterval(() => {
      setLeft((p) => {
        let { d, h, m, s } = p;
        s -= 1;
        if (s < 0) { s = 59; m -= 1; }
        if (m < 0) { m = 59; h -= 1; }
        if (h < 0) { h = 23; d -= 1; }
        return { d: Math.max(0, d), h, m, s };
      });
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="relative mx-auto w-[300px] sm:w-[340px]">
      <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-[#e9dcc9] via-transparent to-[#f3e7d8] blur-2xl" />
      <div className="relative overflow-hidden rounded-[2rem] border border-[#e6d9c5] bg-white shadow-2xl">
        <div className="relative h-[300px] overflow-hidden">
          <img src="/covers/first-dance.jpg" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#221c17]/20 via-[#221c17]/40 to-[#221c17]/85" />
          <div className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-white">
            <p className="text-[8px] uppercase tracking-[0.4em] opacity-80">Düğün Davetiyesi</p>
            <p className="mt-3 font-display text-3xl font-light leading-tight">Ayşe<span className="mx-1.5 opacity-70">&</span>Umut</p>
            <p className="mt-2 text-[10px] uppercase tracking-[0.3em] opacity-80">15 Eylül 2026 · 19:30</p>
            <div className="mt-4 grid grid-cols-4 gap-1.5 text-center">
              {[
                { v: left.d, l: 'gün' }, { v: left.h, l: 'sa' }, { v: left.m, l: 'dk' }, { v: left.s, l: 'sn' },
              ].map((x) => (
                <div key={x.l} className="rounded-md bg-white/15 px-1.5 py-1 backdrop-blur">
                  <p className="font-display text-sm font-semibold">{x.v}</p>
                  <p className="text-[6px] uppercase tracking-widest opacity-75">{x.l}</p>
                </div>
              ))}
            </div>
            {!opened && (
              <button onClick={() => setOpened(true)} className="mt-5 rounded-full border border-white/50 bg-white/10 px-4 py-1.5 text-[9px] font-semibold uppercase tracking-[0.2em] backdrop-blur">
                Zarfı aç
              </button>
            )}
          </div>
        </div>

        <div className="space-y-2.5 p-4">
          <div className="flex items-center justify-between">
            <p className="text-[9px] uppercase tracking-[0.2em] text-muted">Katılım bildirimi</p>
            <span className="text-[9px] text-muted">124 yanıt</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setRsvp('yes')}
              className={cn('rounded-lg border px-2 py-2 text-[10px] font-semibold transition', rsvp === 'yes' ? 'border-[#c2a173] bg-[#c2a173] text-white' : 'border-sand text-ink-soft')}
            >
              <Check className="mx-auto mb-0.5 h-3 w-3" /> Katılıyorum
            </button>
            <button
              onClick={() => setRsvp('no')}
              className={cn('rounded-lg border px-2 py-2 text-[10px] font-semibold transition', rsvp === 'no' ? 'border-rose bg-rose text-white' : 'border-sand text-ink-soft')}
            >
              <X className="mx-auto mb-0.5 h-3 w-3" /> Katılamıyorum
            </button>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-cream px-2.5 py-2">
            <QrCode className="h-4 w-4 text-gold" />
            <p className="text-[9px] leading-tight text-ink-soft">Masalardaki QR ile anı duvarına fotoğraf ekle</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-cream px-2.5 py-2">
            <MapPin className="h-4 w-4 text-gold" />
            <p className="text-[9px] leading-tight text-ink-soft">Boğaz Garden · tek dokunuş navigasyon</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Landing() {
  const { t } = useI18n();
  const [site, setSite] = useState<PublicSite | null>(null);
  const [themes, setThemes] = useState<ThemeMeta[]>([]);
  const [activeTheme, setActiveTheme] = useState('klasik');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    api.get<PublicSite>('/public/site').then(setSite).catch(() => setSite(null));
    api.get<ThemeMeta[]>('/public/themes').then(setThemes).catch(() => setThemes([]));
    document.title = 'Polimersoft · Dijital Düğün ve Özel Gün Davetiyesi';
  }, []);

  const whatsapp = site?.whatsapp_number || '';
  const hasWhatsapp = /\d{6,}/.test(whatsapp);
  const supportEmail = site?.support_email || 'info@polimersoft.com';
  const prices = site?.plan_prices || {};
  const gallery = themes.length ? themes : THEMES.map((x) => ({ ...x, colors: x.swatch, name: x.name, tagline: x.tagline, mood: x.mood, premium: x.premium, id: x.id }));
  const showTheme = useMemo(() => THEMES.find((x) => x.id === activeTheme) || THEMES[0], [activeTheme]);

  return (
    <div className="min-h-screen bg-ivory">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-sand/70 bg-ivory/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <a href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-ivory"><Heart className="h-4 w-4" /></span>
            <span className="font-display text-lg font-semibold tracking-tight text-ink">Polimersoft</span>
          </a>
          <nav className="hidden items-center gap-5 md:flex lg:gap-7">
            {[
              ['#acilis-animasyonlari', 'Açılışlar'], ['#temalar', t('nav.themes')], ['#ozellikler', t('nav.modules')], ['#nasil', t('nav.how')],
              ['#paketler', t('nav.pricing')], ['#sss', t('nav.faq')],
            ].map(([href, label]) => (
              <a key={href} href={href} className="text-[13px] font-medium text-ink-soft transition-colors hover:text-ink">{label}</a>
            ))}
            <a href="/hakkimizda" className="text-[13px] font-medium text-ink-soft transition-colors hover:text-ink">{t('nav.about')}</a>
            <a href="/iletisim" className="text-[13px] font-medium text-ink-soft transition-colors hover:text-ink">{t('nav.contact')}</a>
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={() => navigate('/login')}>{t('nav.login')}</Button>
            <Button size="sm" onClick={() => navigate('/login?register=1')}>{t('nav.start')}</Button>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="paper absolute inset-0 opacity-70" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:px-8 lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/70 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#8a6a3d]">
              <Sparkles className="h-3 w-3" /> {t('hero.eyebrow')}
            </span>
            <h1 className="mt-6 font-display text-4xl font-light leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
              {t('hero.title1')}
              <span className="mt-1 block italic text-[#8a6a3d]">{t('hero.title2')}</span>
            </h1>
            <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-ink-soft">{t('hero.sub')}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button size="lg" onClick={() => navigate('/login?register=1')}>
                {t('hero.cta')} <ArrowRight className="h-4 w-4 rtl-flip" />
              </Button>
              <a href={`/d/kus-civiltisi`} target="_blank" rel="noreferrer">
                <Button size="lg" variant="secondary">{t('hero.cta2')}</Button>
              </a>
            </div>
            <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{t('hero.note')}</p>

            <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-sand pt-6">
              {[
                ['2 dk', 'kurulum'],
                ['%0', 'ek ücret'],
                ['5', 'dil'],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="font-display text-2xl font-semibold text-ink">{v}</dt>
                  <dd className="mt-0.5 text-[10px] uppercase tracking-[0.16em] text-muted">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex justify-center lg:justify-end">
            <div className="breathe"><HeroInvitation /></div>
          </div>
        </div>
      </section>

      {/* Opening animations (video intros) */}
      <IntroShowcase />

      {/* Theme gallery */}
      <section id="temalar" className="border-y border-sand bg-white py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="Tasarım" title={t('themes.title')} sub={t('themes.sub')} />
          <div className="mt-12 grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {gallery.map((th) => (
                <button
                  key={th.id}
                  onClick={() => setActiveTheme(th.id)}
                  className={cn(
                    'group relative overflow-hidden rounded-2xl border text-left transition-all hover:-translate-y-0.5 hover:shadow-lg',
                    activeTheme === th.id ? 'border-gold ring-2 ring-gold/25' : 'border-sand',
                  )}
                >
                  <div className="h-24 w-full" style={{ background: `linear-gradient(135deg, ${th.colors[0]} 0%, ${th.colors[1]} 55%, ${th.colors[2]} 100%)` }} />
                  <div className="p-3">
                    <p className="font-display text-sm font-semibold text-ink">{th.name}</p>
                    <p className="mt-0.5 text-[10px] text-muted">{th.mood}</p>
                  </div>
                  {th.premium && (
                    <span className="absolute right-2 top-2 rounded-full bg-ink/85 px-2 py-0.5 text-[8px] font-bold uppercase tracking-wide text-ivory">
                      {t('themes.premium')}
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="rounded-2xl border border-sand bg-ivory p-5">
              <p className="text-[10px] uppercase tracking-[0.24em] text-muted">Canlı önizleme</p>
              <div
                className="mt-4 overflow-hidden rounded-xl p-6 text-center"
                style={{ background: showTheme.colors.bg, color: showTheme.colors.ink, border: `1px solid ${showTheme.colors.line}` }}
              >
                <p className="text-[8px] uppercase tracking-[0.32em]" style={{ color: showTheme.colors.muted }}>Düğün Davetiyesi</p>
                <p className="mt-3 text-2xl font-light" style={{ fontFamily: showTheme.fonts.display }}>
                  Ayşe <span className="opacity-60">&</span> Umut
                </p>
                <div className="mx-auto my-3 h-px w-10" style={{ background: showTheme.colors.accent }} />
                <p className="text-[10px]" style={{ color: showTheme.colors.muted }}>15 Eylül 2026 · 19:30</p>
                <p className="mt-1 text-[10px]" style={{ color: showTheme.colors.muted }}>Boğaz Garden, İstanbul</p>
                <div className="mt-4 rounded-lg px-3 py-2 text-[10px] font-semibold" style={{ background: showTheme.colors.accent, color: '#fff' }}>
                  Katılıyorum
                </div>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                <b className="text-ink">{showTheme.name}</b> — {showTheme.tagline}. Renk paletini ve yazı tipini panele girdiğinizde bu görünüm anında değişir.
              </p>
              <Button className="mt-4" full size="sm" onClick={() => navigate('/login?register=1')}>{t('themes.preview')}</Button>
            </div>
          </div>
        </div>
      </section>

      {/* Modules */}
      <section id="ozellikler" className="py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="Deneyim" title={t('modules.title')} sub={t('modules.sub')} />
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((m) => (
              <div key={m.title} className="group rounded-2xl border border-sand bg-white p-5 transition-all hover:-translate-y-0.5 hover:border-gold/40 hover:shadow-md">
                <div className="flex items-start justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream text-[#8a6a3d]"><m.icon className="h-4.5 w-4.5" /></span>
                  <span className="rounded-full bg-ivory px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-muted">{m.tag}</span>
                </div>
                <h3 className="mt-4 font-display text-[15px] font-semibold text-ink">{m.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">{m.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="nasil" className="bg-ink py-16 text-ivory lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-soft">Süreç</p>
            <h2 className="mt-3 font-display text-3xl font-light sm:text-4xl">{t('how.title')}</h2>
          </div>
          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {STEPS.map((s) => (
              <div key={s.n} className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <p className="font-display text-3xl font-light text-gold-soft">{s.n}</p>
                <h3 className="mt-3 font-display text-lg">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ivory/70">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="paketler" className="py-16 lg:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="Paketler" title={t('pricing.title')} sub={t('pricing.sub')} />
          <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
            {PLAN_ORDER.map((id: PlanId) => {
              const p = PLANS[id];
              const price = prices[id];
              return (
                <div
                  key={id}
                  className={cn(
                    'relative flex flex-col rounded-2xl border bg-white p-5',
                    p.popular ? 'border-gold shadow-xl ring-2 ring-gold/20' : 'border-sand',
                  )}
                >
                  {p.popular && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-3 py-1 text-[9px] font-bold uppercase tracking-wider text-white">
                      {t('pricing.popular')}
                    </span>
                  )}
                  <div className="flex items-center gap-2">
                    {id === 'yearly' ? <Crown className="h-4 w-4 text-gold" /> : <Heart className="h-4 w-4 text-gold" />}
                    <h3 className="font-display text-[15px] font-semibold text-ink">{t(`plan.${id}`)}</h3>
                  </div>
                  <p className="mt-1 text-[10px] uppercase tracking-[0.16em] text-muted">{p.days} {t('pricing.day')}</p>
                  <div className="mt-3 font-display text-2xl font-semibold text-ink">
                    {price ? price : <span className="text-sm font-medium text-muted">{t('pricing.ask')}</span>}
                  </div>
                  <div className="mt-3 space-y-1 border-y border-sand py-3 text-[12px]">
                    <p className="flex justify-between"><span className="text-muted">{t('feat.events')}</span><span className="font-semibold">{p.maxEvents ?? '∞'}</span></p>
                    <p className="flex justify-between"><span className="text-muted">{t('feat.rsvp')}</span><span className="font-semibold">{p.maxRsvp ?? '∞'}</span></p>
                    <p className="flex justify-between"><span className="text-muted">{t('feat.themes')}</span><span className="font-semibold">{p.themeCount}</span></p>
                  </div>
                  <ul className="mt-3 flex-1 space-y-1.5">
                    {FEATURE_ROWS.slice(3).map((row) => {
                      const val = planCell(p, row);
                      return (
                        <li key={row.key} className="flex items-start gap-2 text-[12px]">
                          {val === 'yes' ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5b7a4b]" /> : <X className="mt-0.5 h-3 w-3 shrink-0 text-[#cfbfae]" />}
                          <span className={val === 'yes' ? 'text-ink-soft' : 'text-muted/70 line-through decoration-[#d9c9b8]'}>{row.label}</span>
                        </li>
                      );
                    })}
                  </ul>
                  <a
                    href={hasWhatsapp ? waLink(whatsapp, t(`plan.${id}`)) : `mailto:${supportEmail}?subject=${encodeURIComponent(`Polimersoft ${t(`plan.${id}`)} paketi`)}`}
                    target={hasWhatsapp ? '_blank' : undefined}
                    rel="noreferrer"
                    className="mt-4"
                  >
                    <Button full size="sm" variant={p.popular ? 'gold' : 'secondary'}>
                      {hasWhatsapp ? <MessageCircle className="h-3.5 w-3.5" /> : <Mail className="h-3.5 w-3.5" />}
                      {hasWhatsapp ? t('pricing.cta') : t('pricing.quote')}
                    </Button>
                  </a>
                </div>
              );
            })}
          </div>

          <div className="mx-auto mt-8 max-w-3xl rounded-2xl border border-sand bg-cream/60 p-4 text-center text-xs leading-relaxed text-ink-soft">
            <strong className="text-ink">Ön Bilgilendirme:</strong> Paket fiyatlarına KDV dahildir; fiyatlar TL cinsindendir. Hizmet dijitaldir, ödeme onaylandığında lisans hesabınıza elektronik olarak tanımlanır. 6502 sayılı Kanun m.15/1-ğ uyarınca dijital hizmetin ifasına başlandığı anda cayma hakkı kullanılamaz; ifaya başlanmamışsa 14 gün içinde iade edilir. Abonelik süre sonunda otomatik yenilenmez; talebiniz üzerine uzatılır. Ayrıntılar için{' '}
            <a href="/kvkk" className="font-semibold text-ink underline underline-offset-2">KVKK ve Ön Bilgilendirme</a> metnine bakın.
          </div>

          {/* Comparison table */}
          <div className="mt-10 overflow-x-auto rounded-2xl border border-sand bg-white">
            <table className="w-full min-w-[720px] text-left text-[12px]">
              <thead>
                <tr className="border-b border-sand bg-cream/60">
                  <th className="px-4 py-3 text-[10px] uppercase tracking-[0.16em] text-muted">Özellik</th>
                  {PLAN_ORDER.map((id) => (
                    <th key={id} className="px-3 py-3 text-center font-display text-[12px] font-semibold text-ink">{t(`plan.${id}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEATURE_ROWS.map((row) => (
                  <tr key={row.key} className="border-b border-sand/60 last:border-0">
                    <td className="px-4 py-2.5 text-ink-soft">{row.label}</td>
                    {PLAN_ORDER.map((id) => (
                      <td key={id} className="px-3 py-2.5 text-center"><Cell value={planCell(PLANS[id], row)} /></td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-y border-sand bg-white py-12">
        <div className="mx-auto grid max-w-5xl gap-6 px-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: ShieldCheck, t: 'KVKK uyumlu', d: 'Verileriniz ayrı tutulur' },
            { icon: BadgeCheck, t: 'Yetkisiz erişim yok', d: 'OTP + CAPTCHA koruması' },
            { icon: Globe2, t: '5 dil', d: 'Arapça dahil, sağdan sola' },
            { icon: LayoutGrid, t: '10 tema', d: 'Renk ve yazı tipi ayarlı' },
          ].map((x) => (
            <div key={x.t} className="flex items-start gap-3">
              <x.icon className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
              <div>
                <p className="text-[13px] font-semibold text-ink">{x.t}</p>
                <p className="text-[11px] text-muted">{x.d}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="sss" className="py-16 lg:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
          <SectionTitle eyebrow="Merak edilenler" title={t('faq.title')} />
          <div className="mt-10 divide-y divide-sand rounded-2xl border border-sand bg-white">
            {FAQ.map((f, i) => (
              <div key={f.q}>
                <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left">
                  <span className="text-[13px] font-semibold text-ink">{f.q}</span>
                  <ChevronDown className={cn('h-4 w-4 shrink-0 text-muted transition-transform', openFaq === i && 'rotate-180')} />
                </button>
                {openFaq === i && <p className="px-5 pb-4 text-[13px] leading-relaxed text-ink-soft">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="relative overflow-hidden bg-ink py-16 text-center text-ivory">
        <img src="/covers/olive-table.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="relative mx-auto max-w-2xl px-6">
          <h2 className="font-display text-3xl font-light sm:text-4xl">Davetiyeniz bu akşam hazır olsun</h2>
          <p className="mt-3 text-sm text-ivory/70">7 gün ücretsiz · Kart istemiyoruz · Kurulum 2 dakika</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Button size="lg" variant="gold" onClick={() => navigate('/login?register=1')}>{t('nav.start')}</Button>
            <a href={hasWhatsapp ? waLink(whatsapp, 'Demo') : `mailto:${supportEmail}`} target={hasWhatsapp ? '_blank' : undefined} rel="noreferrer">
              <Button size="lg" variant="secondary" className="!border-white/30 !bg-white/10 !text-ivory hover:!bg-white/20">
                {hasWhatsapp ? <MessageCircle className="h-4 w-4" /> : <Mail className="h-4 w-4" />} Bize ulaşın
              </Button>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-sand bg-cream/60">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
            <div className="sm:col-span-2 lg:col-span-5">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-ivory"><Heart className="h-4 w-4" /></span>
                <span className="font-display text-lg font-semibold text-ink">Polimersoft</span>
              </div>
              <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-ink-soft">
                {site?.about_text || 'Çiftlerin ve organizasyon ekiplerinin dijital davetiye sürecini tek panelden yönettiği platform.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['KVKK uyumlu', '5 dil', 'QR anı duvarı'].map((x) => (
                  <span key={x} className="rounded-full border border-sand bg-white px-2.5 py-1 text-[10px] font-semibold text-ink-soft">{x}</span>
                ))}
              </div>
            </div>
            <div className="lg:col-span-2">
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-ink">{t('footer.product')}</p>
              <ul className="space-y-2 text-[13px] text-ink-soft">
                <li><a className="hover:text-ink" href="#temalar">{t('nav.themes')}</a></li>
                <li><a className="hover:text-ink" href="#ozellikler">{t('nav.modules')}</a></li>
                <li><a className="hover:text-ink" href="#paketler">{t('nav.pricing')}</a></li>
                <li><button className="hover:text-ink" onClick={() => navigate('/login?register=1')}>{t('nav.start')}</button></li>
              </ul>
            </div>
            <div className="lg:col-span-3">
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-ink">{t('footer.legal')}</p>
              <ul className="space-y-2 text-[13px] text-ink-soft">
                <li><a className="hover:text-ink" href="/kvkk">{t('footer.kvkk')}</a></li>
                <li><a className="hover:text-ink" href="/cerez-politikasi">{t('footer.cookie')}</a></li>
                <li><a className="hover:text-ink" href="/gizlilik-politikasi">{t('footer.privacy')}</a></li>
                <li><a className="hover:text-ink" href="/kullanim-kosullari">{t('footer.terms')}</a></li>
                <li><a className="hover:text-ink" href="/hakkimizda">{t('footer.about')}</a></li>
              </ul>
            </div>
            <div className="sm:col-span-2 lg:col-span-2">
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-ink">{t('footer.contact')}</p>
              <ul className="space-y-2 text-[13px] text-ink-soft">
                <li><a className="hover:text-ink" href="/iletisim">{t('nav.contact')}</a></li>
                <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 text-muted" /><a className="hover:text-ink" href={`mailto:${supportEmail}`}>{supportEmail}</a></li>
                {hasWhatsapp && (
                  <li className="flex items-center gap-2"><MessageCircle className="h-3.5 w-3.5 text-[#5b7a4b]" /><a className="hover:text-ink" href={waLink(whatsapp, 'Destek')} target="_blank" rel="noreferrer">WhatsApp</a></li>
                )}
                <li className="flex items-center gap-2"><CalendarPlus className="h-3.5 w-3.5 text-muted" /><span>Hafta içi 09:00–18:00</span></li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-sand pt-6 text-[11px] text-muted sm:flex-row">
            <p>© {new Date().getFullYear()} Polimersoft. {t('footer.rights')}</p>
            <div className="flex items-center gap-4">
              <a className="hover:text-ink" href="/hakkimizda">{t('nav.about')}</a>
              <a className="hover:text-ink" href="/iletisim">{t('nav.contact')}</a>
              <a className="hover:text-ink" href="/kvkk">KVKK</a>
              <a className="hover:text-ink" href="/kullanim-kosullari">Koşullar</a>
            </div>
          </div>
          <p className="mt-4 text-center text-[11px] leading-relaxed text-muted">
            Polimersoft · Gaziosmanpaşa, İstanbul · +90 543 507 33 42 · info@polimersoft.com
          </p>
        </div>
      </footer>

      {/* Mobile sticky CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-ivory/95 p-3 backdrop-blur sm:hidden">
        <Button full onClick={() => navigate('/login?register=1')}>{t('hero.cta')} <ArrowRight className="h-4 w-4 rtl-flip" /></Button>
      </div>
      <div className="h-16 sm:hidden" />

      {/* WhatsApp support */}
      {hasWhatsapp && (
        <a
          href={waLink(whatsapp, 'Destek')}
          target="_blank"
          rel="noreferrer"
          className="fixed bottom-24 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl transition-transform hover:scale-105 sm:bottom-6 sm:right-6"
          style={{ height: 54, width: 54 }}
          aria-label="WhatsApp destek"
        >
          <MessageCircle className="h-7 w-7" />
        </a>
      )}
    </div>
  );
}
