import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Compass,
  Copy,
  Gift,
  Heart,
  Leaf,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Send,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Timer,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Captcha, type CaptchaValue } from '../components/Captcha';
import { navigate } from '../lib/router';
import { api, type PublicSite } from '../lib/api';
import { Button, Input, Label, Select, Textarea, cn } from '../components/ui';

export type InfoKind = 'hakkimizda' | 'iletisim';

const TITLES: Record<InfoKind, string> = {
  hakkimizda: 'Hakkımızda',
  iletisim: 'İletişim',
};

const DEFAULT_ABOUT = `Polimersoft, çiftlerin ve organizasyon ekiplerinin dijital davetiye sürecini tek panelden yönettiği platformdur.

Düğün, nişan, kına ve sünnet gibi özel günleriniz için zarif dijital davetiyeler hazırlarsınız. Katılım bildirimleri anında toplanır, masa planı kolayca düzenlenir ve misafirlerin çektiği fotoğraflar tek albümde birikir.

Amacımız, davetiyeyi bir kâğıt parçasından çıkarıp günlerce yaşayan bir deneyime dönüştürmek. Verileriniz KVKK'ya uygun olarak Türkiye'deki sunucularda saklanır.`;

const DEFAULT_CONTACT = `Sorularınız, teknik destek talepleriniz ve kurumsal iş birlikleri için bize e-posta veya WhatsApp üzerinden ulaşabilirsiniz. Hafta içi 09:00–18:00 saatleri arasında en kısa sürede dönüş yapıyoruz.`;

const GLASS =
  'rounded-3xl border border-white/70 bg-white/70 shadow-[0_24px_60px_-36px_rgba(34,28,23,0.45)] backdrop-blur-xl';

const ADVANTAGES = [
  {
    icon: Send,
    title: 'Anında Paylaşım',
    desc: 'Davetiyeniz hazır olduğu an WhatsApp veya kısa mesajla paylaşılır. Misafir linke dokunur, davetiyeyi saniyeler içinde açar.',
  },
  {
    icon: ClipboardList,
    title: 'Kolay LCV Takibi',
    desc: 'Kimin geldiği, kaç kişi olacağı ve notları tek panelde toplanır. Listeyi Excel olarak indirip masalara yerleştirin.',
  },
  {
    icon: Leaf,
    title: 'Çevre Dostu',
    desc: 'Kâğıt, baskı ve kargo derdi yok. Davetiniz dijital ortamda yaşar, doğaya ek yük getirmez.',
  },
  {
    icon: Palette,
    title: 'Kişiye Özel Tasarım',
    desc: 'Her davetliye adı yazılı link, her çifte kendi teması. Renk, yazı tipi ve fotoğraflar size ait.',
  },
];

const TRUST = [
  {
    icon: Timer,
    title: '2 dakikada yayında',
    desc: 'Hesabınızı açın, temayı seçin, isimleri girin. Davetiyeniz aynı gün paylaşıma hazır.',
  },
  {
    icon: Gift,
    title: '7 gün ücretsiz',
    desc: 'Kart bilgisi istemiyoruz. Tüm özellikleri önce deneyin, sonra karar verin.',
  },
  {
    icon: ShieldCheck,
    title: 'KVKK uyumlu altyapı',
    desc: "Verileriniz Türkiye'deki sunucularda ayrı tutulur, erişim yetkiyle sınırlıdır.",
  },
  {
    icon: Smartphone,
    title: 'Her ekranda kusursuz',
    desc: 'Telefon, tablet ve masaüstünde aynı akıcılıkta açılan davetiyeler.',
  },
];

const SUBJECTS = [
  { value: 'genel-bilgi', label: 'Genel Bilgi' },
  { value: 'paket-lisans', label: 'Paket & Lisans' },
  { value: 'teknik-destek', label: 'Teknik Destek' },
  { value: 'oneri', label: 'Öneri' },
];

function ContactPage({ site }: { site: PublicSite | null }) {
  const supportEmail = site?.support_email || 'info@polimersoft.com';
  const whatsapp = site?.whatsapp_number || '';
  const hasWhatsapp = /\d{6,}/.test(whatsapp);
  const waDigits = whatsapp.replace(/\D/g, '');
  const waHref = `https://wa.me/${waDigits}?text=${encodeURIComponent('Merhaba, Polimersoft hakkında bilgi almak istiyorum.')}`;
  const contactBody = (site?.contact_text && site.contact_text.trim()) || DEFAULT_CONTACT;

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    subject: 'genel-bilgi',
    message: '',
    kvkk: false,
    website: '',
  });
  const [captcha, setCaptcha] = useState<CaptchaValue>({ id: '', answer: '', token: '' });
  const [captchaReset, setCaptchaReset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState<{ mailed: boolean; message: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!form.kvkk) {
      setError("KVKK Aydınlatma Metni'ni okuduğunuzu işaretlemeniz gerekir.");
      return;
    }
    if (!captcha.token && !(captcha.id && captcha.answer.trim())) {
      setError('Güvenlik doğrulamasını tamamlayın.');
      return;
    }
    setBusy(true);
    try {
      const res = await api.post<{ success: boolean; mailed: boolean; message: string }>('/contact', {
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: form.subject,
        message: form.message.trim(),
        kvkk: true,
        website: form.website,
        captchaId: captcha.id,
        captcha: captcha.answer,
        turnstileToken: captcha.token,
      });
      setSent({ mailed: !!res.mailed, message: res.message });
    } catch (err) {
      setError((err as Error).message || 'Mesaj gönderilemedi. Lütfen tekrar deneyin.');
      setCaptchaReset((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  const resetForm = () => {
    setForm({ name: '', email: '', phone: '', subject: 'genel-bilgi', message: '', kvkk: false, website: '' });
    setSent(null);
    setError('');
    setCaptcha({ id: '', answer: '', token: '' });
    setCaptchaReset((n) => n + 1);
  };

  return (
    <>
      <section className="fade-in">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/70 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a6a3d] shadow-sm backdrop-blur">
            <MessageCircle className="h-3 w-3" /> Bize ulaşın
          </span>
          <h1 className="mt-5 font-display text-4xl font-light leading-[1.08] tracking-tight text-ink sm:text-5xl">
            İletişim
          </h1>
          <p className="mt-4 whitespace-pre-line text-[15px] leading-relaxed text-ink-soft">{contactBody}</p>
        </div>
      </section>

      <section className="mt-10 grid items-start gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        {/* Left: contact details */}
        <div className="grid min-w-0 gap-4">
          <div className={cn(GLASS, 'p-6')}>
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f4e8d7] to-white text-[#8a6a3d] shadow-sm">
                <Mail className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">E-posta</p>
                <a
                  href={`mailto:${supportEmail}`}
                  className="mt-1 block break-all font-display text-xl font-semibold text-ink transition hover:text-[#8a6a3d]"
                >
                  {supportEmail}
                </a>
                <p className="mt-1.5 text-xs leading-relaxed text-muted">Sorularınız ve talepleriniz için doğrudan yazabilirsiniz.</p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:${supportEmail}?subject=${encodeURIComponent('Polimersoft — İletişim')}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-ink px-4 py-2 text-xs font-semibold text-ivory transition hover:bg-ink-soft"
                  >
                    <Mail className="h-3.5 w-3.5" /> E-posta gönder
                  </a>
                  <CopyEmailButton email={supportEmail} />
                </div>
              </div>
            </div>
          </div>

          {hasWhatsapp && (
            <a
              href={waHref}
              target="_blank"
              rel="noreferrer"
              className={cn(GLASS, 'group flex items-start gap-4 p-6 transition duration-300 hover:-translate-y-0.5 hover:bg-white/85')}
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#e9f3e4] text-[#4f8a3d] shadow-sm">
                <MessageCircle className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">WhatsApp Hızlı Destek</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0 text-muted transition group-hover:text-ink" />
                </span>
                <span className="mt-1 block font-display text-xl font-semibold text-ink">{formatPhone(waDigits)}</span>
                <span className="mt-1.5 block text-xs leading-relaxed text-muted">
                  Tek dokunuşla yazın, mesajınıza genellikle birkaç dakika içinde dönüş yapıyoruz.
                </span>
              </span>
            </a>
          )}

          <div className={cn(GLASS, 'p-6')}>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-[#8a6a3d]">
                <Clock className="h-4.5 w-4.5" />
              </span>
              <p className="font-display text-[15px] font-semibold text-ink">Çalışma saatleri</p>
            </div>
            <dl className="mt-4 space-y-3 text-[13px]">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <dt className="text-muted">Hafta içi</dt>
                <dd className="font-semibold text-ink">09:00 – 18:00</dd>
              </div>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <dt className="text-muted">Hafta sonu</dt>
                <dd className="font-semibold text-ink">E-posta ile ulaşabilirsiniz</dd>
              </div>
              <div className="flex flex-wrap items-start justify-between gap-2 border-t border-sand/80 pt-3">
                <dt className="flex items-center gap-1.5 text-muted">
                  <Timer className="h-3.5 w-3.5" /> Yanıt süresi
                </dt>
                <dd className="font-semibold text-ink">Genellikle aynı iş günü</dd>
              </div>
            </dl>
          </div>

          <div className={cn(GLASS, 'p-6')}>
            <div className="flex items-start gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-[#8a6a3d]">
                <MapPin className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">Adres</p>
                <p className="mt-1 font-display text-[15px] font-semibold text-ink">Gaziosmanpaşa, İstanbul</p>
                <p className="mt-1 text-xs leading-relaxed text-muted">Yüz yüze görüşme için önceden randevu almanızı rica ederiz.</p>
              </div>
            </div>
            <p className="mt-4 flex items-start gap-2 border-t border-sand/80 pt-4 text-[11.5px] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sage" />
              <span>
                Formda paylaştığınız bilgiler yalnızca talebinizi yanıtlamak için kullanılır.{' '}
                <a
                  href="/kvkk"
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-ink underline decoration-gold/60 underline-offset-2 hover:decoration-gold"
                >
                  KVKK Aydınlatma Metni
                </a>
              </span>
            </p>
          </div>
        </div>

        {/* Right: contact form */}
        <div className="relative min-w-0">
          <div className="pointer-events-none absolute -inset-3 rounded-[2.4rem] bg-gradient-to-br from-[#f1e2ce]/70 via-transparent to-[#f5eadf]/70 blur-2xl" />
          <div className={cn(GLASS, 'relative bg-white/80 p-6 sm:p-8')}>
            <div className="flex items-start gap-4">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-ink text-ivory shadow-sm">
                <Send className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-2xl font-semibold text-ink">Bize yazın</h2>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">
                  Formu doldurun; mesajınız doğrudan <span className="font-semibold text-ink">{supportEmail}</span> adresine iletilsin.
                </p>
              </div>
            </div>

            {sent ? (
              <div className="fade-in flex flex-col items-center py-10 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-[#eaf1e2] text-sage">
                  <CheckCircle2 className="h-8 w-8" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-semibold text-ink">Mesajınız bize ulaştı</h3>
                <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">{sent.message}</p>
                <div className="mt-6 flex flex-wrap justify-center gap-2">
                  <Button variant="secondary" onClick={resetForm}>
                    Yeni mesaj gönder
                  </Button>
                  <Button variant="ghost" onClick={() => navigate('/')}>
                    Ana sayfaya dön
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={submit} className="mt-6 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="min-w-0">
                    <Label>Ad Soyad</Label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                      minLength={2}
                      maxLength={120}
                      autoComplete="name"
                      placeholder="Adınız ve soyadınız"
                      className="text-base sm:text-sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <Label>E-posta</Label>
                    <Input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                      maxLength={160}
                      autoComplete="email"
                      placeholder="ornek@eposta.com"
                      className="text-base sm:text-sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <Label>
                      Telefon <span className="font-normal normal-case tracking-normal text-muted/80">(opsiyonel)</span>
                    </Label>
                    <Input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      maxLength={25}
                      autoComplete="tel"
                      placeholder="+90 5xx xxx xx xx"
                      className="text-base sm:text-sm"
                    />
                  </div>
                  <div className="min-w-0">
                    <Label>Konu</Label>
                    <Select
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      className="text-base sm:text-sm"
                    >
                      {SUBJECTS.map((s) => (
                        <option key={s.value} value={s.value}>
                          {s.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>

                <div>
                  <Label>Mesaj</Label>
                  <Textarea
                    rows={5}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    required
                    minLength={10}
                    maxLength={3000}
                    placeholder="Size nasıl yardımcı olabiliriz?"
                    className="min-h-[132px] resize-y text-base sm:text-sm"
                  />
                  <div className="mt-1 flex justify-end text-[10px] text-muted">{form.message.length}/3000</div>
                </div>

                <div className="hidden" aria-hidden="true">
                  <label>
                    Web sitesi
                    <input
                      type="text"
                      tabIndex={-1}
                      autoComplete="off"
                      value={form.website}
                      onChange={(e) => setForm({ ...form, website: e.target.value })}
                    />
                  </label>
                </div>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-soft">
                  <input
                    type="checkbox"
                    checked={form.kvkk}
                    onChange={(e) => setForm({ ...form, kvkk: e.target.checked })}
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border-sand accent-[#c2a173]"
                  />
                  <span>
                    <a
                      href="/kvkk"
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-ink underline decoration-gold/60 underline-offset-2 hover:decoration-gold"
                    >
                      KVKK Aydınlatma Metni
                    </a>
                    &apos;ni okudum; kişisel verilerimin talebimi yanıtlamak amacıyla işlenmesini onaylıyorum.
                  </span>
                </label>

                <div className="min-w-0 max-w-full overflow-hidden">
                  <Captcha onChange={setCaptcha} resetSignal={captchaReset} />
                </div>

                {error && (
                  <p
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose/25 bg-[#fbeceb] px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                <Button type="submit" full size="lg" disabled={busy}>
                  {busy ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Gönderiliyor…
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4" /> Mesajı Gönder
                    </>
                  )}
                </Button>
                <p className="flex items-start justify-center gap-1.5 text-center text-[10px] leading-relaxed text-muted">
                  <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" />
                  Mesajınız panelde kayıt altına alınır; e-posta iletimi geçici olarak aksasa bile talebiniz kaybolmaz.
                </p>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function AboutPage({ site }: { site: PublicSite | null }) {
  const aboutBody = (site?.about_text && site.about_text.trim()) || DEFAULT_ABOUT;
  const showNote = aboutBody !== DEFAULT_ABOUT;

  return (
    <>
      <section className="fade-in">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white/70 px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a6a3d] shadow-sm backdrop-blur">
            <Sparkles className="h-3 w-3" /> Polimersoft
          </span>
          <h1 className="mt-6 font-display text-4xl font-light leading-[1.08] tracking-tight text-ink sm:text-5xl lg:text-6xl">
            Davetinizi <span className="italic text-[#8a6a3d]">dijitale taşıyoruz</span>
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-soft">
            Polimersoft; düğün, nişan, kına ve özel gün davetiyelerini tek bir linkte buluşturan dijital davetiye platformudur.
            Zarif tasarım, canlı katılım takibi ve misafirlerinizden kalan anılar aynı yerde.
          </p>
          <div className="ornament mt-7">
            <Heart className="h-3.5 w-3.5" />
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-5 md:grid-cols-2">
        <article className={cn(GLASS, 'p-7 transition duration-300 hover:-translate-y-0.5')}>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f4e8d7] to-white text-[#8a6a3d] shadow-sm">
            <BookOpen className="h-5 w-5" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold text-ink">Hikayemiz</h2>
          <p className="mt-3 text-[14px] leading-[1.8] text-ink-soft">
            Polimersoft, düğün ve özel gün davetiyelerini dijital çağa taşımak için kuruldu. Yola çıkarken tek bir soru vardı:
            Kâğıt davetiye günlerce elden ele dolaşırken, kimin geleceğini neden net bilmiyoruz? Bugün çiftler ve organizasyon
            ekipleri davetiyelerini Polimersoft panelinden hazırlıyor; misafirler linke dokunarak katılım bildiriyor, anı duvarına
            fotoğraf bırakıyor. Davetin tamamı tek bir linkte yaşıyor.
          </p>
        </article>

        <article className={cn(GLASS, 'p-7 transition duration-300 hover:-translate-y-0.5')}>
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f4e8d7] to-white text-[#8a6a3d] shadow-sm">
            <Compass className="h-5 w-5" />
          </span>
          <h2 className="mt-5 font-display text-2xl font-semibold text-ink">Vizyonumuz</h2>
          <p className="mt-3 text-[14px] leading-[1.8] text-ink-soft">
            Dijital davetiyeyi düğün hazırlığının en keyifli adımlarından biri hâline getirmek istiyoruz. Tasarımın zarif,
            kullanımın kolay, verinin güvende olduğu bir platform kurmaya devam ediyoruz. Polimersoft&apos;un her güncellemesinde
            aynı ölçü var: çiftin işini kolaylaştırmak, misafirin deneyimini güzelleştirmek.
          </p>
        </article>
      </section>

      <section className="mt-16 sm:mt-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">Neden dijital?</p>
          <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">Neden Dijital Davetiye?</h2>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft sm:text-base">
            Kâğıt davetiyenin sıcaklığını koruyup paylaşımı, takibi ve anı biriktirmeyi tek ekrana taşıdık.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {ADVANTAGES.map((a) => (
            <div
              key={a.title}
              className={cn(GLASS, 'group p-6 transition duration-300 hover:-translate-y-1 hover:bg-white/85')}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-[#f4e8d7] to-white text-[#8a6a3d] shadow-sm transition duration-300 group-hover:scale-105">
                <a.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-5 font-display text-lg font-semibold text-ink">{a.title}</h3>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-soft">{a.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 sm:mt-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold">Güven &amp; hız</p>
          <h2 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl">
            Davetiniz güvenli ellerde, hazır olması dakikalar sürer
          </h2>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST.map((item) => (
            <div
              key={item.title}
              className="rounded-3xl border border-white/70 bg-white/55 p-5 shadow-[0_18px_40px_-30px_rgba(34,28,23,0.4)] backdrop-blur-xl transition duration-300 hover:-translate-y-0.5 hover:bg-white/75"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cream text-[#8a6a3d]">
                  <item.icon className="h-4 w-4" />
                </span>
                <p className="font-display text-[15px] font-semibold text-ink">{item.title}</p>
              </div>
              <p className="mt-3 text-[12.5px] leading-relaxed text-ink-soft">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {showNote && (
        <section className={cn(GLASS, 'mt-16 p-7')}>
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted">Polimersoft&apos;tan</p>
          <p className="mt-3 whitespace-pre-line text-[14px] leading-[1.8] text-ink-soft">{aboutBody}</p>
        </section>
      )}

      <section className="mt-16 sm:mt-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-12 text-center text-ivory shadow-[0_30px_70px_-40px_rgba(34,28,23,0.9)] sm:px-12 sm:py-16">
          <img src="/covers/guests-cheering.jpg" alt="" className="absolute inset-0 h-full w-full object-cover opacity-25" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink/60 via-ink/70 to-ink/90" />
          <div className="relative mx-auto max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-gold-soft">Hazır mısınız?</p>
            <h2 className="mt-3 font-display text-3xl font-light leading-tight sm:text-4xl">Davetiyeniz bu akşam hazır olsun</h2>
            <p className="mt-3 text-sm leading-relaxed text-ivory/70">7 gün ücretsiz · Kart istemiyoruz · Kurulum 2 dakika</p>
            <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Button size="lg" variant="gold" className="w-full sm:w-auto" onClick={() => navigate('/login?register=1')}>
                Hemen Davetiyeni Oluştur <ArrowRight className="h-4 w-4 rtl-flip" />
              </Button>
              <a href="/#paketler" className="w-full sm:w-auto">
                <Button size="lg" variant="secondary" className="w-full !border-white/30 !bg-white/10 !text-ivory hover:!bg-white/20">
                  Paketleri İncele
                </Button>
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export function InfoPage({ kind }: { kind: InfoKind }) {
  const { t } = useI18n();
  const [site, setSite] = useState<PublicSite | null>(null);

  useEffect(() => {
    api.get<PublicSite>('/public/site').then(setSite).catch(() => setSite(null));
  }, []);

  useEffect(() => {
    document.title = `${TITLES[kind]} · Polimersoft`;
  }, [kind]);

  return (
    <div className="relative min-h-screen bg-ivory">
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-[620px] bg-gradient-to-b from-[#f4eadc] via-ivory to-ivory" />
        <div className="paper absolute inset-x-0 top-0 h-[620px] opacity-60" />
        <div className="absolute -right-24 top-8 h-80 w-80 rounded-full bg-gold/25 blur-3xl" />
        <div className="absolute -left-24 top-72 h-72 w-72 rounded-full bg-[#e9c9b8]/30 blur-3xl" />
        <div className="absolute right-1/3 top-[720px] h-64 w-64 rounded-full bg-gold/10 blur-3xl" />
      </div>

      <header className="sticky top-0 z-40 border-b border-white/60 bg-ivory/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-4 sm:px-6">
          <a href="/" className="flex min-w-0 shrink items-center gap-2 sm:gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ink text-ivory shadow-sm sm:h-9 sm:w-9">
              <Heart className="h-4 w-4" />
            </span>
            <span className="hidden truncate font-display text-base font-semibold tracking-tight text-ink min-[360px]:inline sm:text-lg">
              Polimersoft
            </span>
          </a>
          <nav className="hidden items-center gap-6 md:flex">
            <a href="/" className="text-[13px] font-medium text-ink-soft transition-colors hover:text-ink">Ana Sayfa</a>
            <a
              href="/hakkimizda"
              className={cn('text-[13px] font-medium transition-colors hover:text-ink', kind === 'hakkimizda' ? 'text-ink' : 'text-ink-soft')}
            >
              Hakkımızda
            </a>
            <a
              href="/iletisim"
              className={cn('text-[13px] font-medium transition-colors hover:text-ink', kind === 'iletisim' ? 'text-ink' : 'text-ink-soft')}
            >
              İletişim
            </a>
            <a href="/#paketler" className="text-[13px] font-medium text-ink-soft transition-colors hover:text-ink">Paketler</a>
          </nav>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <LanguageSwitcher />
            <Button variant="ghost" size="sm" className="hidden sm:inline-flex" onClick={() => navigate('/login')}>
              {t('nav.login')}
            </Button>
            <Button size="sm" className="px-3 text-[11px] sm:px-4 sm:text-xs" onClick={() => navigate('/login?register=1')}>
              {t('nav.start')}
            </Button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pt-14">
        {kind === 'hakkimizda' ? <AboutPage site={site} /> : <ContactPage site={site} />}
      </main>

      <footer className="relative border-t border-sand/70 bg-white/50 backdrop-blur">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div className="lg:col-span-2">
              <a href="/" className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-ivory">
                  <Heart className="h-4 w-4" />
                </span>
                <span className="font-display text-lg font-semibold tracking-tight text-ink">Polimersoft</span>
              </a>
              <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-ink-soft">
                Düğün, nişan, kına ve özel günler için zarif dijital davetiyeler. Katılım takibi, masa planı ve anı duvarı tek panelde.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {['KVKK uyumlu', '5 dil', 'QR anı duvarı'].map((x) => (
                  <span key={x} className="rounded-full border border-sand bg-white/80 px-2.5 py-1 text-[10px] font-semibold text-ink-soft">
                    {x}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-ink">Keşfet</p>
              <ul className="space-y-2 text-[13px] text-ink-soft">
                <li><a className="transition-colors hover:text-ink" href="/hakkimizda">Hakkımızda</a></li>
                <li><a className="transition-colors hover:text-ink" href="/iletisim">İletişim</a></li>
                <li><a className="transition-colors hover:text-ink" href="/#paketler">Paketler</a></li>
                <li><a className="transition-colors hover:text-ink" href="/login">Giriş</a></li>
              </ul>
            </div>
            <div>
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-ink">Yasal</p>
              <ul className="space-y-2 text-[13px] text-ink-soft">
                <li><a className="transition-colors hover:text-ink" href="/kvkk">KVKK Aydınlatma</a></li>
                <li><a className="transition-colors hover:text-ink" href="/cerez-politikasi">Çerez Politikası</a></li>
                <li><a className="transition-colors hover:text-ink" href="/gizlilik-politikasi">Gizlilik Politikası</a></li>
                <li><a className="transition-colors hover:text-ink" href="/kullanim-kosullari">Kullanım Koşulları</a></li>
              </ul>
            </div>
          </div>
          <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-sand/80 pt-5 text-center text-[11px] text-muted sm:flex-row sm:text-left">
            <p>© {new Date().getFullYear()} Polimersoft. Tüm hakları saklıdır.</p>
            <p>Gaziosmanpaşa, İstanbul · info@polimersoft.com</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

function CopyEmailButton({ email }: { email: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(email);
      } else {
        const ta = document.createElement('textarea');
        ta.value = email;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      if (timer.current) window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <button
      type="button"
      onClick={copy}
      aria-live="polite"
      className="inline-flex items-center gap-1.5 rounded-full border border-sand bg-white/80 px-3.5 py-2 text-xs font-semibold text-ink-soft transition hover:border-gold/60 hover:text-ink"
    >
      {copied ? <Check className="h-3.5 w-3.5 text-sage" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? 'Kopyalandı' : 'Kopyala'}
    </button>
  );
}

function formatPhone(digits: string): string {
  if (digits.length === 12 && digits.startsWith('90')) {
    return `+90 ${digits.slice(2, 5)} ${digits.slice(5, 8)} ${digits.slice(8, 10)} ${digits.slice(10)}`;
  }
  return `+${digits}`;
}
