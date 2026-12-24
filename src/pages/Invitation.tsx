import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  Copy,
  Gift,
  Heart,
  MapPin,
  Music4,
  QrCode,
  RotateCcw,
  Send,
  Sparkles,
  Users,
  VolumeX,
  X,
} from 'lucide-react';
import { useI18n } from '../i18n';
import { api, type PublicIntroVideo, type PublicIntros, type PublicInvitation } from '../lib/api';
import { navigate } from '../lib/router';
import { EVENT_TYPE_LABEL, themeById } from '../data/themes';
import { Captcha } from '../components/Captcha';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Envelope3D } from '../components/Envelope3D';
import { Button, Input, Label, Select, Textarea, cn } from '../components/ui';

interface Props {
  slug: string;
  guestName: string;
  openWall: boolean;
  introSlug?: string | null;
}

/** Full-screen opening animation shown before the envelope. */
function IntroGate({ video, onOpen }: { video: PublicIntroVideo; onOpen: () => void }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const vid = ref.current;
    if (!vid) return;
    vid.muted = true;
    void vid.play().then(() => setStarted(true)).catch(() => setStarted(false));
  }, [video.id]);

  const open = () => {
    ref.current?.pause();
    onOpen();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-black text-white">
      <video
        ref={ref}
        src={video.video_url}
        poster={video.poster_url || undefined}
        muted
        loop
        playsInline
        autoPlay
        preload="auto"
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-black/80" />
      <div className="relative flex h-full w-full flex-col items-center justify-between px-6 py-10">
        <p className="text-[9px] uppercase tracking-[0.4em] text-white/70">{video.title}</p>
        <div className="w-full max-w-sm text-center">
          {!started && (
            <button
              type="button"
              onClick={() => { const vid = ref.current; if (vid) { vid.muted = true; void vid.play().then(() => setStarted(true)).catch(() => undefined); } }}
              className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-white/40 bg-white/10 backdrop-blur"
              aria-label="Açılış animasyonunu oynat"
            >
              <span className="ml-1 block h-0 w-0 border-y-[8px] border-l-[12px] border-y-transparent border-l-white" />
            </button>
          )}
          <p className="mb-4 text-[10px] uppercase tracking-[0.32em] text-white/70">Açılış animasyonu</p>
          <button
            type="button"
            onClick={open}
            className="w-full rounded-full border border-white/60 bg-white/15 px-6 py-3.5 text-[12px] font-semibold uppercase tracking-[0.22em] text-white backdrop-blur transition-colors hover:bg-white hover:text-ink"
          >
            Davetiyeyi Aç
          </button>
        </div>
      </div>
    </div>
  );
}

function useCountdown(target: string | null) {
  const [left, setLeft] = useState({ d: 0, h: 0, m: 0, s: 0, done: false });
  useEffect(() => {
    if (!target) return;
    const tick = () => {
      const diff = new Date(target).getTime() - Date.now();
      if (diff <= 0) return setLeft({ d: 0, h: 0, m: 0, s: 0, done: true });
      setLeft({
        d: Math.floor(diff / 86400000),
        h: Math.floor((diff % 86400000) / 3600000),
        m: Math.floor((diff % 3600000) / 60000),
        s: Math.floor((diff % 60000) / 1000),
        done: false,
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);
  return left;
}

function buildIcs(data: PublicInvitation) {
  const e = data.event;
  const start = e.eventAt ? new Date(e.eventAt) : new Date();
  const end = new Date(start.getTime() + 4 * 3600000);
  const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const title = `${e.brideName || ''} & ${e.groomName || ''} — ${EVENT_TYPE_LABEL[e.type] || 'Davet'}`;
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Polimersoft//Davetiye//TR', 'BEGIN:VEVENT',
    `UID:${e.id}@polimersoft`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`,
    `SUMMARY:${title}`,
    `LOCATION:${(e.venueName || '')} ${(e.venueAddress || '')}`.replace(/\n/g, ' '),
    `DESCRIPTION:${(e.invitationText || '').replace(/\n/g, ' ')}`,
    'END:VEVENT', 'END:VCALENDAR',
  ];
  return 'data:text/calendar;charset=utf8,' + encodeURIComponent(lines.join('\r\n'));
}

export function Invitation({ slug, guestName, openWall, introSlug }: Props) {
  const { t } = useI18n();
  const [data, setData] = useState<PublicInvitation | null>(null);
  const [error, setError] = useState('');
  const [opened, setOpened] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  const [overrideIntro, setOverrideIntro] = useState<PublicIntroVideo | null>(null);
  const [rsvpSent, setRsvpSent] = useState(false);
  const [form, setForm] = useState({ name: guestName, status: 'yes', adults: 2, children: 0, note: '', phone: '' });
  const [captcha, setCaptcha] = useState({ id: '', answer: '', token: '' });
  const [captchaReset, setCaptchaReset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [rsvpKvkk, setRsvpKvkk] = useState(false);
  const [copied, setCopied] = useState(false);
  const [musicOn, setMusicOn] = useState(false);
  const [replayKey, setReplayKey] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  // Latest values for callbacks that must stay stable across renders.
  const dataRef = useRef<PublicInvitation | null>(null);
  const eventRef = useRef<PublicInvitation['event'] | null>(null);

  useEffect(() => {
    dataRef.current = data;
    eventRef.current = data?.event ?? null;
  }, [data]);

  // Release the audio element when leaving the invitation.
  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    api.get<PublicInvitation>(`/public/invitation/${slug}`)
      .then((d) => {
        setData(d);
        document.title = `${d.event.brideName || ''} & ${d.event.groomName || ''} · ${EVENT_TYPE_LABEL[d.event.type] || 'Davetiye'}`;
      })
      .catch((e) => setError((e as Error).message));
  }, [slug]);

  useEffect(() => {
    if (!introSlug) return setOverrideIntro(null);
    api.get<PublicIntros>('/public/intros')
      .then((res) => setOverrideIntro(res.videos.find((v) => v.slug === introSlug) || null))
      .catch(() => setOverrideIntro(null));
  }, [introSlug]);

  const introVideo = overrideIntro || data?.event.introVideo || null;

  const theme = themeById(data?.event.theme);
  const countdown = useCountdown(data?.event.eventAt || null);
  const heroPhoto = data?.event.heroPhoto || '/covers/couple-laughing.jpg';

  const dateText = useMemo(() => {
    if (!data?.event.eventAt) return '';
    const d = new Date(data.event.eventAt);
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  }, [data]);

  const timeText = useMemo(() => {
    if (!data?.event.eventAt) return '';
    return new Date(data.event.eventAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  }, [data]);

  /** Starts the soundscape. Called from the envelope tap so autoplay is allowed. */
  const startMusic = useCallback(() => {
    if (!eventRef.current?.audioUrl || !dataRef.current?.capabilities.music) return;
    try {
      if (!audioRef.current) {
        const audio = new Audio(eventRef.current.audioUrl);
        audio.loop = true;
        audio.volume = 0.55;
        audioRef.current = audio;
      }
      void audioRef.current
        .play()
        .then(() => setMusicOn(true))
        .catch(() => setMusicOn(false));
    } catch {
      setMusicOn(false);
    }
  }, []);

  /** Muting must never touch the invitation view itself. */
  const toggleMusic = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) {
      startMusic();
      return;
    }
    if (audio.paused) {
      void audio.play().then(() => setMusicOn(true)).catch(() => setMusicOn(false));
    } else {
      audio.pause();
      setMusicOn(false);
    }
  }, [startMusic]);

  // Every hook lives above the early returns: a hook after them changes the
  // hook count between renders and React tears the tree down (#310).
  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-cream px-6">
        <div className="max-w-sm text-center">
          <p className="font-display text-2xl text-ink">Davetiye bulunamadı</p>
          <p className="mt-2 text-sm text-ink-soft">{error}</p>
          <Button className="mt-5" onClick={() => navigate('/')}>{t('common.back')}</Button>
        </div>
      </div>
    );
  }

  if (!data) {
    return <div className="flex min-h-screen items-center justify-center bg-cream text-sm text-muted">{t('common.loading')}</div>;
  }

  const e = data.event;
  const style = {
    background: theme.colors.bg,
    color: theme.colors.ink,
    fontFamily: theme.fonts.body,
  } as React.CSSProperties;

  const submitRsvp = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setBusy(true);
    try {
      await api.post(`/public/rsvp/${slug}`, { ...form, kvkk: rsvpKvkk, captchaId: captcha.id, captcha: captcha.answer, turnstileToken: captcha.token });
      setRsvpSent(true);
    } catch (err) {
      alert((err as Error).message);
      setCaptchaReset((n) => n + 1);
    } finally {
      setBusy(false);
    }
  };

  const copyIban = async () => {
    await navigator.clipboard.writeText(e.iban || '');
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const replayEnvelope = () => {
    audioRef.current?.pause();
    audioRef.current = null;
    setMusicOn(false);
    setReplayKey((k) => k + 1);
    setOpened(false);
  };

  // Opening animation gate: plays before the envelope when the event has an intro.
  if (!introDone && introVideo) {
    return <IntroGate video={introVideo} onOpen={() => setIntroDone(true)} />;
  }

  // Envelope gate: first impression matters, so the cover stays clean.
  if (!opened) {
    return (
      <Envelope3D
        key={replayKey}
        theme={theme}
        couple={`${e.brideName || ''} & ${e.groomName || ''}`}
        dateText={`${dateText}${timeText ? ` · ${timeText}` : ''}`}
        typeLabel={EVENT_TYPE_LABEL[e.type] || 'Davet'}
        guestName={guestName}
        invitationText={e.invitationText}
        onActivate={startMusic}
        onComplete={() => setOpened(true)}
      />
    );
  }

  return (
    <div style={style} className="min-h-screen">
      {/* Cover */}
      <section className="relative h-[86vh] min-h-[560px] overflow-hidden">
        <img src={heroPhoto} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0" style={{ background: theme.overlay }} />
        <div className="absolute inset-x-0 top-4 flex items-center justify-between px-4">
          <span className="rounded-full bg-white/10 px-3 py-1 text-[10px] uppercase tracking-[0.25em] text-white/85 backdrop-blur">
            {EVENT_TYPE_LABEL[e.type] || 'Davet'}
          </span>
          {data.capabilities.multiLanguage && <LanguageSwitcher dark />}
        </div>
        <div className="relative flex h-full flex-col items-center justify-center px-6 text-center text-white">
          {e.invitationText && <p className="mb-5 max-w-sm text-[11px] uppercase tracking-[0.28em] opacity-80">{e.invitationText}</p>}
          <h1 className="font-display text-5xl font-light leading-[1.05] sm:text-7xl" style={{ fontFamily: theme.fonts.display }}>
            {e.brideName}
            <span className="mx-2 block text-3xl opacity-70 sm:inline sm:text-4xl">&</span>
            {e.groomName}
          </h1>
          {(e.brideParents || e.groomParents) && (
            <p className="mt-5 text-xs leading-relaxed opacity-80">
              {e.brideParents}{e.brideParents && e.groomParents ? ' · ' : ''}{e.groomParents}
            </p>
          )}
          <div className="mt-7 h-px w-16 bg-white/50" />
          <p className="mt-5 font-display text-xl" style={{ fontFamily: theme.fonts.display }}>{dateText}</p>
          {timeText && <p className="mt-1 text-xs uppercase tracking-[0.3em] opacity-80">{timeText}</p>}
          {guestName && <p className="mt-6 rounded-full bg-white/10 px-4 py-1.5 text-[11px] backdrop-blur">Sayın {guestName}</p>}
          <a href="#rsvp" className="mt-8">
            <Button variant="secondary" size="sm" className="!bg-white/90 !text-ink hover:!bg-white">{t('inv.rsvp')}</Button>
          </a>
        </div>
        <div className="absolute inset-x-0 bottom-4 flex justify-center text-white/70"><ChevronDown className="h-5 w-5 breathe" /></div>
      </section>

      {/* Countdown */}
      {e.showCountdown && data.capabilities.countdown && (
        <section className="px-6 py-12" style={{ borderBottom: `1px solid ${theme.colors.line}` }}>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[10px] uppercase tracking-[0.3em]" style={{ color: theme.colors.muted }}>{t('inv.countdown')}</p>
            <div className="mt-5 grid grid-cols-4 gap-2 sm:gap-4">
              {[
                { v: countdown.d, l: t('demo.days') },
                { v: countdown.h, l: t('demo.hours') },
                { v: countdown.m, l: 'dk' },
                { v: countdown.s, l: 'sn' },
              ].map((x) => (
                <div key={x.l} className="rounded-xl py-3" style={{ background: theme.colors.accentSoft }}>
                  <p className="font-display text-2xl font-semibold sm:text-3xl" style={{ color: theme.colors.ink }}>{x.v}</p>
                  <p className="mt-0.5 text-[9px] uppercase tracking-[0.18em]" style={{ color: theme.colors.muted }}>{x.l}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Venue */}
      <section className="px-6 py-12">
        <div className="mx-auto max-w-xl">
          <div className="ornament mb-6 text-sm" style={{ color: theme.colors.accent }}>✦</div>
          <h2 className="text-center font-display text-2xl font-semibold" style={{ fontFamily: theme.fonts.display }}>{t('inv.venue')}</h2>
          <div className="mt-6 space-y-3">
            <div className="rounded-xl p-4" style={{ background: theme.colors.surface, border: `1px solid ${theme.colors.line}` }}>
              <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em]" style={{ color: theme.colors.muted }}>
                <MapPin className="h-3.5 w-3.5" /> {EVENT_TYPE_LABEL[e.type] || 'Düğün'}
              </p>
              <p className="mt-2 font-display text-lg" style={{ fontFamily: theme.fonts.display }}>{e.venueName || '—'}</p>
              <p className="mt-1 text-xs leading-relaxed" style={{ color: theme.colors.muted }}>{e.venueAddress}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {e.mapUrl && (
                  <a href={e.mapUrl} target="_blank" rel="noreferrer">
                    <Button size="sm" variant="secondary"><MapPin className="h-3.5 w-3.5" /> {t('inv.map')}</Button>
                  </a>
                )}
                <a href={buildIcs(data)} download={`${e.slug}.ics`}>
                  <Button size="sm" variant="secondary"><CalendarPlus className="h-3.5 w-3.5" /> {t('inv.calendar')}</Button>
                </a>
              </div>
            </div>

            {e.kinaAt && (
              <div className="rounded-xl p-4" style={{ background: theme.colors.surface, border: `1px solid ${theme.colors.line}` }}>
                <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em]" style={{ color: theme.colors.muted }}>
                  <Sparkles className="h-3.5 w-3.5" /> {t('inv.kina')}
                </p>
                <p className="mt-2 font-display text-lg" style={{ fontFamily: theme.fonts.display }}>{e.kinaVenue || '—'}</p>
                <p className="mt-1 text-xs" style={{ color: theme.colors.muted }}>
                  {new Date(e.kinaAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
                  {' · '}
                  {new Date(e.kinaAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Story / timeline */}
      {(e.story || (e.timeline && e.timeline.length > 0)) && (
        <section className="px-6 py-12" style={{ background: theme.colors.accentSoft }}>
          <div className="mx-auto max-w-xl">
            {e.story && (
              <>
                <h2 className="text-center font-display text-2xl font-semibold" style={{ fontFamily: theme.fonts.display }}>{t('inv.story')}</h2>
                <p className="mt-4 text-center text-sm leading-relaxed" style={{ color: theme.colors.ink }}>{e.story}</p>
              </>
            )}
            {e.timeline && e.timeline.length > 0 && (
              <div className="mt-8">
                <p className="text-center text-[10px] uppercase tracking-[0.3em]" style={{ color: theme.colors.muted }}>{t('inv.timeline')}</p>
                <ol className="mt-5 space-y-3">
                  {e.timeline.map((item, i) => (
                    <li key={i} className="flex gap-3 rounded-xl p-3" style={{ background: theme.colors.surface }}>
                      <span className="font-display text-sm font-semibold" style={{ color: theme.colors.accent, minWidth: 54 }}>{item.time}</span>
                      <span>
                        <span className="block text-sm font-semibold">{item.title}</span>
                        {item.note && <span className="mt-0.5 block text-xs" style={{ color: theme.colors.muted }}>{item.note}</span>}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Gallery */}
      {e.gallery.length > 0 && (
        <section className="px-6 py-12">
          <div className="mx-auto max-w-3xl">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {e.gallery.slice(0, 6).map((src, i) => (
                <div key={i} className={cn('overflow-hidden rounded-xl', i === 0 && 'col-span-2 row-span-2')}>
                  <img src={src} alt="" className="h-full w-full object-cover" loading="lazy" />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* RSVP */}
      <section id="rsvp" className="px-6 py-14" style={{ background: theme.colors.surface }}>
        <div className="mx-auto max-w-md">
          <div className="text-center">
            <Users className="mx-auto h-6 w-6" style={{ color: theme.colors.accent }} />
            <h2 className="mt-3 font-display text-2xl font-semibold" style={{ fontFamily: theme.fonts.display }}>{t('inv.rsvp')}</h2>
            <p className="mt-1 text-xs" style={{ color: theme.colors.muted }}>
              {data.stats.attending > 0 && `${data.stats.attending} ${t('demo.guests')} · `}
              {data.stats.responses} yanıt
            </p>
          </div>

          {rsvpSent ? (
            <div className="mt-6 rounded-xl p-6 text-center" style={{ background: theme.colors.accentSoft }}>
              <Check className="mx-auto h-8 w-8" style={{ color: theme.colors.accent }} />
              <p className="mt-3 text-sm font-semibold">{t('inv.sent')}</p>
            </div>
          ) : (
            <form onSubmit={submitRsvp} className="mt-6 space-y-3">
              <div>
                <Label>Ad soyad</Label>
                <Input required value={form.name} onChange={(ev) => setForm({ ...form, name: ev.target.value })} placeholder="Adınız" />
              </div>
              <div>
                <Label>{t('inv.rsvp')}</Label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { v: 'yes', l: t('inv.yes'), icon: Check },
                    { v: 'no', l: t('inv.no'), icon: X },
                    { v: 'maybe', l: t('inv.maybe'), icon: Clock },
                  ].map((opt) => (
                    <button
                      key={opt.v}
                      type="button"
                      onClick={() => setForm({ ...form, status: opt.v })}
                      className={cn('rounded-xl border px-2 py-2.5 text-[11px] font-semibold transition', form.status === opt.v ? 'text-white' : '')}
                      style={
                        form.status === opt.v
                          ? { background: theme.colors.accent, borderColor: theme.colors.accent }
                          : { borderColor: theme.colors.line, color: theme.colors.ink }
                      }
                    >
                      <opt.icon className="mx-auto mb-1 h-3.5 w-3.5" />
                      {opt.l}
                    </button>
                  ))}
                </div>
              </div>
              {form.status === 'yes' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>{t('inv.adults')}</Label>
                    <Select value={String(form.adults)} onChange={(ev) => setForm({ ...form, adults: Number(ev.target.value) })}>
                      {[1, 2, 3, 4, 5, 6].map((n) => <option key={n} value={n}>{n}</option>)}
                    </Select>
                  </div>
                  <div>
                    <Label>{t('inv.children')}</Label>
                    <Select value={String(form.children)} onChange={(ev) => setForm({ ...form, children: Number(ev.target.value) })}>
                      {[0, 1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                    </Select>
                  </div>
                </div>
              )}
              <div>
                <Label>{t('inv.note')}</Label>
                <Textarea rows={2} value={form.note} onChange={(ev) => setForm({ ...form, note: ev.target.value })} placeholder="Alerji, ulaşım, özel istek…" />
              </div>
              <label className="flex items-start gap-2 text-[11px] leading-relaxed" style={{ color: theme.colors.muted }}>
                <input
                  type="checkbox"
                  required
                  checked={rsvpKvkk}
                  onChange={(ev) => setRsvpKvkk(ev.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 rounded"
                  style={{ accentColor: theme.colors.accent }}
                />
                <span>
                  <a href="/kvkk" target="_blank" rel="noreferrer" className="font-semibold underline underline-offset-2" style={{ color: theme.colors.ink }}>
                    KVKK Aydınlatma Metni
                  </a>
                  &apos;ni okudum, aydınlatıldım.
                </span>
              </label>
              <Captcha onChange={(v) => setCaptcha(v)} resetSignal={captchaReset} />
              <Button type="submit" full disabled={busy || !rsvpKvkk} style={{ background: theme.colors.accent }}>
                {busy ? '…' : t('inv.send')}
              </Button>
            </form>
          )}
        </div>
      </section>

      {/* Memory wall teaser */}
      {e.allowMemoryWall && (
        <section className="px-6 py-12 text-center">
          <QrCode className="mx-auto h-6 w-6" style={{ color: theme.colors.accent }} />
          <h2 className="mt-3 font-display text-xl font-semibold" style={{ fontFamily: theme.fonts.display }}>{t('wall.title')}</h2>
          <p className="mx-auto mt-2 max-w-xs text-xs" style={{ color: theme.colors.muted }}>
            Masalardaki QR kodu okutun ya da aşağıdaki butona dokunun; çektiğiniz fotoğraf ve notlar çiftin albümüne eklensin.
          </p>
          <Button className="mt-4" variant="secondary" onClick={() => navigate(`/ani-duvari/${slug}${guestName ? `?misafir=${encodeURIComponent(guestName)}` : ''}`)}>
            {t('inv.memory')}
          </Button>
        </section>
      )}

      {/* Gift */}
      {e.showGift && e.iban && (
        <section className="px-6 py-12" style={{ background: theme.colors.accentSoft }}>
          <div className="mx-auto max-w-md rounded-xl p-5 text-center" style={{ background: theme.colors.surface, border: `1px solid ${theme.colors.line}` }}>
            <Gift className="mx-auto h-5 w-5" style={{ color: theme.colors.accent }} />
            <p className="mt-2 font-display text-lg font-semibold" style={{ fontFamily: theme.fonts.display }}>{t('inv.gift')}</p>
            <p className="mt-1 text-xs" style={{ color: theme.colors.muted }}>Uzaktan katılamıyorsanız</p>
            <p className="mt-3 break-all font-mono text-sm">{e.iban}</p>
            <p className="text-xs" style={{ color: theme.colors.muted }}>{e.ibanHolder}</p>
            <Button size="sm" variant="secondary" className="mt-3" onClick={copyIban}>
              <Copy className="h-3.5 w-3.5" /> {copied ? 'Kopyalandı' : t('inv.copy')}
            </Button>
          </div>
        </section>
      )}

      {/* Floating controls: sound + replay the envelope */}
      <div className="fixed bottom-5 right-4 z-40 flex flex-col items-end gap-2">
        {data.capabilities.music && e.audioUrl && (
          <button
            onClick={toggleMusic}
            className="flex h-12 w-12 items-center justify-center rounded-full shadow-lg transition-transform hover:scale-105"
            style={{ background: theme.colors.accent, color: theme.colors.surface }}
            aria-label={musicOn ? 'Sesi kapat' : 'Sesi aç'}
            aria-pressed={musicOn}
          >
            {musicOn ? <Music4 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
          </button>
        )}
        <button
          onClick={replayEnvelope}
          className="flex items-center gap-1.5 rounded-full border px-3 py-2 text-[10px] font-semibold uppercase tracking-[0.14em] shadow-sm backdrop-blur"
          style={{
            background: `${theme.colors.surface}d9`,
            borderColor: theme.colors.line,
            color: theme.colors.ink,
          }}
          aria-label="Zarfı tekrar göster"
        >
          <RotateCcw className="h-3 w-3" /> Zarfı tekrar göster
        </button>
      </div>

      <footer className="px-6 py-8 text-center text-[10px] uppercase tracking-[0.25em]" style={{ color: theme.colors.muted, borderTop: `1px solid ${theme.colors.line}` }}>
        {data.whiteLabel ? (
          <span className="inline-flex items-center gap-1.5"><Heart className="h-3 w-3" /> {e.brideName} & {e.groomName}</span>
        ) : (
          <>Polimersoft · dijital davetiye</>
        )}
      </footer>
      <div className="h-16" />
    </div>
  );
}
