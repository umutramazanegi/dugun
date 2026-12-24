import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Heart, Play, RotateCcw, Sparkles, X } from 'lucide-react';
import { api, type PublicIntroCategory, type PublicIntroVideo, type PublicIntros } from '../lib/api';
import { navigate } from '../lib/router';
import { Button, SectionTitle, cn } from './ui';

export function rememberIntro(slug: string) {
  try {
    window.localStorage.setItem('ps:intro', slug);
  } catch {
    /* storage kapalıysa seçim yalnızca URL ile taşınır */
  }
}

function useInViewPlayback(enabled: boolean) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const play = useCallback(() => {
    const vid = ref.current;
    if (!vid) return;
    vid.muted = true;
    void vid.play().catch(() => undefined);
  }, []);
  const stop = useCallback((reset = false) => {
    const vid = ref.current;
    if (!vid) return;
    vid.pause();
    if (reset) {
      try { vid.currentTime = 0; } catch { /* metadata henüz yoksa */ }
    }
  }, []);
  useEffect(() => {
    if (!enabled) stop(false);
  }, [enabled, stop]);
  return { ref, play, stop };
}

function IntroCard({ video, onPreview }: { video: PublicIntroVideo; onPreview: (v: PublicIntroVideo) => void }) {
  const [playing, setPlaying] = useState(false);
  const { ref, play, stop } = useInViewPlayback(playing);

  return (
    <article
      className="group relative overflow-hidden rounded-2xl border border-sand bg-ink/90 shadow-sm transition-all hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-lg"
      onMouseEnter={() => { setPlaying(true); play(); }}
      onMouseLeave={() => { setPlaying(false); stop(true); }}
    >
      <button
        type="button"
        onClick={() => {
          if (playing) { setPlaying(false); stop(true); } else { setPlaying(true); play(); }
        }}
        className="relative block aspect-[9/16] w-full cursor-pointer text-left"
        aria-label={`${video.title} açılışını oynat`}
      >
        <video
          ref={ref}
          src={video.video_url}
          poster={video.poster_url || undefined}
          muted
          loop
          playsInline
          preload="metadata"
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-black/20" />
        {!playing && (
          <span className="pointer-events-none absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur transition-transform group-hover:scale-110">
            <Play className="ml-0.5 h-5 w-5" />
          </span>
        )}
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/45 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/90 backdrop-blur">
          {video.category_name || (video.tone === 'dark' ? 'Koyu' : 'Açık')}
        </span>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3.5">
          <p className="font-display text-lg font-semibold text-white drop-shadow">{video.title}</p>
          {video.description && <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-white/75">{video.description}</p>}
        </div>
      </button>
      <div className="absolute right-3 top-3">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onPreview(video); }}
          className="rounded-full border border-white/25 bg-black/45 px-3 py-1.5 text-[10px] font-semibold text-white backdrop-blur transition-colors hover:bg-black/70"
        >
          Canlı Önizle
        </button>
      </div>
    </article>
  );
}

function PhonePreview({ video, onClose }: { video: PublicIntroVideo; onClose: () => void }) {
  const [revealed, setRevealed] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  useEffect(() => {
    setRevealed(false);
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    vid.muted = true;
    void vid.play().catch(() => undefined);
  }, [video.id]);

  const replay = () => {
    setRevealed(false);
    const vid = videoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    void vid.play().catch(() => undefined);
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-ink/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`${video.title} canlı önizleme`} onClick={onClose}>
      <div className="relative my-auto flex w-full max-w-md flex-col items-center" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-2 right-0 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur transition-colors hover:bg-white/25 sm:-right-10 sm:top-0"
          aria-label="Önizlemeyi kapat"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Vertical phone frame */}
        <div className="relative w-[280px] shrink-0 overflow-hidden rounded-[2.6rem] border-[9px] border-[#15151a] bg-black shadow-2xl ring-1 ring-white/10 sm:w-[300px]">
          <div className="pointer-events-none absolute left-1/2 top-2 z-20 h-5 w-24 -translate-x-1/2 rounded-full bg-[#15151a]" />
          <div className="relative aspect-[9/19.2] w-full overflow-hidden bg-black">
            <video
              ref={videoRef}
              src={video.video_url}
              poster={video.poster_url || undefined}
              muted
              loop
              playsInline
              preload="metadata"
              className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-500', revealed ? 'opacity-0' : 'opacity-100')}
            />

            {revealed ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-[#fbf7ef] via-[#f3e7d8] to-[#e9d8c2] px-5 text-center text-[#2f2620]">
                <p className="text-[8px] uppercase tracking-[0.32em] text-[#8a6a3d]">Düğün Davetiyesi</p>
                <Heart className="mt-5 h-5 w-5 text-[#b08d55]" />
                <p className="mt-3 font-display text-3xl font-light leading-tight" style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}>
                  Ayşe <span className="opacity-60">&</span> Umut
                </p>
                <span className="my-4 h-px w-10 bg-[#b08d55]/60" />
                <p className="text-[11px] text-[#6b5a47]">15 Eylül 2026 · 19:30</p>
                <p className="mt-0.5 text-[11px] text-[#6b5a47]">Boğaz Garden, İstanbul</p>
                <div className="mt-6 w-full rounded-full bg-[#b08d55] px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white">
                  Katılıyorum
                </div>
                <button
                  type="button"
                  onClick={replay}
                  className="mt-4 inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a6a3d]"
                >
                  <RotateCcw className="h-3 w-3" /> Baştan oynat
                </button>
              </div>
            ) : (
              <>
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-center">
                  <p className="font-display text-lg font-semibold text-white drop-shadow">{video.title}</p>
                  {video.description && <p className="mx-auto mt-1 max-w-[230px] text-[11px] leading-snug text-white/80">{video.description}</p>}
                  <button
                    type="button"
                    onClick={() => setRevealed(true)}
                    className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/60 bg-white/15 px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white backdrop-blur transition-colors hover:bg-white hover:text-ink"
                  >
                    <Play className="h-3.5 w-3.5" /> Davetiyeyi Aç
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="mt-5 w-full rounded-2xl border border-white/15 bg-white/[0.06] p-4 text-center backdrop-blur">
          <p className="text-[10px] uppercase tracking-[0.24em] text-gold-soft">{video.category_name || 'Açılış Animasyonu'}</p>
          <p className="mt-1 font-display text-xl font-semibold text-ivory">{video.title}</p>
          <Button
            className="mt-3"
            full
            variant="gold"
            onClick={() => {
              rememberIntro(video.slug);
              navigate(`/login?register=1&intro=${encodeURIComponent(video.slug)}`);
              onClose();
            }}
          >
            Bu İntro ile Davetiye Oluştur <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export function IntroShowcase() {
  const [data, setData] = useState<PublicIntros | null>(null);
  const [activeCategory, setActiveCategory] = useState('all');
  const [preview, setPreview] = useState<PublicIntroVideo | null>(null);

  useEffect(() => {
    api.get<PublicIntros>('/public/intros').then(setData).catch(() => setData(null));
  }, []);

  const videos = data?.videos || [];
  const categories: PublicIntroCategory[] = data?.categories || [];
  const filtered = useMemo(
    () => (activeCategory === 'all' ? videos : videos.filter((v) => v.category_slug === activeCategory)),
    [videos, activeCategory],
  );

  if (!videos.length) return null;

  return (
    <section id="acilis-animasyonlari" className="relative overflow-hidden border-b border-sand bg-cream/60 py-16 lg:py-20">
      <div className="paper pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionTitle
          eyebrow="Açılış"
          title="Açılış Animasyonları"
          sub="Davetiyeniz açılmadan önce misafirinizi karşılayan 17 özel video intro. Beğendiğinize tıklayın, canlı önizleyin ve davetiyenize ekleyin."
        />

        <div className="mt-8 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={cn(
              'rounded-full border px-4 py-1.5 text-[12px] font-semibold transition-colors',
              activeCategory === 'all' ? 'border-ink bg-ink text-ivory' : 'border-sand bg-white text-ink-soft hover:border-gold/50',
            )}
          >
            Tümü <span className="ml-1 opacity-60">{videos.length}</span>
          </button>
          {categories.map((c) => {
            const count = videos.filter((v) => v.category_slug === c.slug).length;
            if (!count) return null;
            return (
              <button
                key={c.slug}
                type="button"
                onClick={() => setActiveCategory(c.slug)}
                className={cn(
                  'rounded-full border px-4 py-1.5 text-[12px] font-semibold transition-colors',
                  activeCategory === c.slug ? 'border-ink bg-ink text-ivory' : 'border-sand bg-white text-ink-soft hover:border-gold/50',
                )}
              >
                {c.name} <span className="ml-1 opacity-60">{count}</span>
              </button>
            );
          })}
          <span className="ml-auto hidden items-center gap-1.5 text-[11px] text-muted sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5 text-gold" /> Kartın üzerine gelin ya da dokunun; oynasın
          </span>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {filtered.map((v) => (
            <IntroCard key={v.id} video={v} onPreview={setPreview} />
          ))}
        </div>
      </div>

      {preview && <PhonePreview video={preview} onClose={() => setPreview(null)} />}
    </section>
  );
}
