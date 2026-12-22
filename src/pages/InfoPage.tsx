import React, { useEffect, useState } from 'react';
import { ArrowLeft, Clock, Heart, Mail, MapPin, MessageCircle } from 'lucide-react';
import { useI18n } from '../i18n';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { navigate } from '../lib/router';
import { api, type PublicSite } from '../lib/api';
import { Button } from '../components/ui';

export type InfoKind = 'hakkimizda' | 'iletisim';

const TITLES: Record<InfoKind, string> = {
  hakkimizda: 'Hakkımızda',
  iletisim: 'İletişim',
};

const DEFAULT_ABOUT = `Polimersoft, çiftlerin ve organizasyon ekiplerinin dijital davetiye sürecini tek panelden yönettiği platformdur.

Düğün, nişan, kına ve sünnet gibi özel günleriniz için zarif dijital davetiyeler hazırlarsınız. Katılım bildirimleri anında toplanır, masa planı kolayca düzenlenir ve misafirlerin çektiği fotoğraflar tek albümde birikir.

Amacımız, davetiyeyi bir kâğıt parçasından çıkarıp günlerce yaşayan bir deneyime dönüştürmek. Verileriniz KVKK'ya uygun olarak Türkiye'deki sunucularda saklanır.`;

const DEFAULT_CONTACT = `Sorularınız, teknik destek talepleriniz ve kurumsal iş birlikleri için bize e-posta veya WhatsApp üzerinden ulaşabilirsiniz. Hafta içi 09:00–18:00 saatleri arasında en kısa sürede dönüş yapıyoruz.`;

export function InfoPage({ kind }: { kind: InfoKind }) {
  const { t } = useI18n();
  const [site, setSite] = useState<PublicSite | null>(null);

  useEffect(() => {
    api.get<PublicSite>('/public/site').then(setSite).catch(() => setSite(null));
    document.title = `${TITLES[kind]} — Polimersoft`;
  }, [kind]);

  const supportEmail = site?.support_email || 'info@polimersoft.com';
  const whatsapp = site?.whatsapp_number || '';
  const hasWhatsapp = /\d{6,}/.test(whatsapp);
  const waHref = `https://wa.me/${whatsapp.replace(/\D/g, '')}`;
  const aboutBody = (site?.about_text && site.about_text.trim()) || DEFAULT_ABOUT;
  const contactBody = (site?.contact_text && site.contact_text.trim()) || DEFAULT_CONTACT;

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-sand">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
          <a href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-ivory"><Heart className="h-4 w-4" /></span>
            <span className="font-display font-semibold text-ink">Polimersoft</span>
          </a>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>{t('nav.login')}</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <button onClick={() => navigate('/')} className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="h-4 w-4 rtl-flip" /> {t('common.back')}
        </button>
        <h1 className="font-display text-3xl font-light tracking-tight text-ink">{TITLES[kind]}</h1>

        {kind === 'hakkimizda' ? (
          <article className="mt-8 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-soft">{aboutBody}</article>
        ) : (
          <>
            <article className="mt-8 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-soft">{contactBody}</article>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              <a href={`mailto:${supportEmail}`} className="flex items-start gap-3 rounded-2xl border border-sand bg-white p-4 transition-colors hover:border-gold/60">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-[#8a6a3d]"><Mail className="h-4.5 w-4.5" /></span>
                <span>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-muted">E-posta</span>
                  <span className="mt-0.5 block text-[13.5px] font-semibold text-ink">{supportEmail}</span>
                </span>
              </a>
              {hasWhatsapp && (
                <a href={waHref} target="_blank" rel="noreferrer" className="flex items-start gap-3 rounded-2xl border border-sand bg-white p-4 transition-colors hover:border-gold/60">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-[#5b7a4b]"><MessageCircle className="h-4.5 w-4.5" /></span>
                  <span>
                    <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-muted">WhatsApp</span>
                    <span className="mt-0.5 block text-[13.5px] font-semibold text-ink">+{whatsapp.replace(/\D/g, '')}</span>
                  </span>
                </a>
              )}
              <div className="flex items-start gap-3 rounded-2xl border border-sand bg-white p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-[#8a6a3d]"><Clock className="h-4.5 w-4.5" /></span>
                <span>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Çalışma saatleri</span>
                  <span className="mt-0.5 block text-[13.5px] font-semibold text-ink">Hafta içi 09:00–18:00</span>
                </span>
              </div>
              <div className="flex items-start gap-3 rounded-2xl border border-sand bg-white p-4">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cream text-[#8a6a3d]"><MapPin className="h-4.5 w-4.5" /></span>
                <span>
                  <span className="block text-[10px] font-bold uppercase tracking-[0.18em] text-muted">Adres</span>
                  <span className="mt-0.5 block text-[13.5px] font-semibold text-ink">Gaziosmanpaşa, İstanbul</span>
                </span>
              </div>
            </div>
          </>
        )}
      </main>
      <footer className="border-t border-sand px-4 py-6 text-center text-[11px] text-muted">
        Polimersoft — Gaziosmanpaşa, İstanbul — +90 543 507 33 42 — info@polimersoft.com
      </footer>
    </div>
  );
}
