import React, { useEffect, useRef, useState } from 'react';
import { Camera, Check, Send, Share2 } from 'lucide-react';
import { useI18n } from '../i18n';
import { api } from '../lib/api';
import { themeById } from '../data/themes';
import { Button, Input, Label, Textarea } from '../components/ui';

interface WallData {
  event: { slug: string; brideName: string | null; groomName: string | null; theme: string; allowMemoryWall: boolean };
  memories: { id: string; guest_name: string | null; type: string; url: string; message: string | null }[];
}

export function MemoryWall({ slug, guestName }: { slug: string; guestName: string }) {
  const { t } = useI18n();
  const [data, setData] = useState<WallData | null>(null);
  const [name, setName] = useState(guestName);
  const [message, setMessage] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'done' | 'error'>('idle');
  const [kvkk, setKvkk] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const load = () =>
    api
      .get<{ event: PublicWallEvent; memories: WallData['memories'] }>(`/public/invitation/${slug}`)
      .then((d) =>
        setData({
          event: {
            slug: d.event.slug,
            brideName: d.event.brideName,
            groomName: d.event.groomName,
            theme: d.event.theme,
            allowMemoryWall: d.event.allowMemoryWall,
          },
          memories: d.memories,
        }),
      )
      .catch((e) => setError((e as Error).message));

  useEffect(() => {
    load();
    document.title = 'Anı duvarı · Polimersoft';
  }, [slug]);

  const theme = themeById(data?.event.theme);

  const submit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!file && !message.trim()) {
      setError('Bir fotoğraf seçin ya da birkaç cümle yazın.');
      return;
    }
    if (!kvkk) {
      setError('KVKK Aydınlatma Metni\'ni okuyup işaretlemeniz gerekiyor.');
      return;
    }
    setState('busy');
    setError('');
    try {
      const body = new FormData();
      body.append('guest_name', name || 'Misafir');
      body.append('message', message);
      body.append('kvkk', kvkk ? 'true' : 'false');
      if (file) body.append('file', file);
      const res = await fetch(`/api/public/memory/${slug}`, { method: 'POST', body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Yüklenemedi');
      setState('done');
      setFile(null);
      setMessage('');
      await load();
    } catch (err) {
      setError((err as Error).message);
      setState('error');
    }
  };

  if (error && !data) {
    return <div className="flex min-h-screen items-center justify-center bg-cream px-6 text-sm text-ink-soft">{error}</div>;
  }

  return (
    <div className="min-h-screen" style={{ background: theme.colors.bg, color: theme.colors.ink }}>
      <header className="px-6 py-10 text-center">
        <p className="text-[10px] uppercase tracking-[0.35em]" style={{ color: theme.colors.muted }}>
          {data?.event.brideName} & {data?.event.groomName}
        </p>
        <h1 className="mt-3 font-display text-3xl font-light" style={{ fontFamily: theme.fonts.display }}>{t('wall.title')}</h1>
        <p className="mx-auto mt-2 max-w-sm text-xs leading-relaxed" style={{ color: theme.colors.muted }}>
          Çektiğiniz fotoğrafları ve birkaç cümleyi buraya bırakın. Hepsi çiftin dijital albümünde toplanıyor.
        </p>
      </header>

      {!data?.event.allowMemoryWall ? (
        <p className="px-6 pb-16 text-center text-sm" style={{ color: theme.colors.muted }}>Bu davetiyede anı duvarı kapalı.</p>
      ) : (
        <>
          <section className="px-5 pb-10">
            <form
              onSubmit={submit}
              className="mx-auto max-w-md space-y-3 rounded-2xl p-5"
              style={{ background: theme.colors.surface, border: `1px solid ${theme.colors.line}` }}
            >
              <div>
                <Label>{t('wall.name')}</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Adınız" />
              </div>
              <div>
                <Label>{t('wall.message')}</Label>
                <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Bir ömür mutluluklar…" />
              </div>
              <div>
                <input
                  ref={inputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                />
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed py-4 text-xs font-semibold"
                  style={{ borderColor: theme.colors.line, color: theme.colors.muted }}
                >
                  <Camera className="h-4 w-4" /> {file ? file.name.slice(0, 40) : t('wall.upload')}
                </button>
              </div>
              <label className="flex items-start gap-2 text-[11px] leading-relaxed" style={{ color: theme.colors.muted }}>
                <input
                  type="checkbox"
                  required
                  checked={kvkk}
                  onChange={(e) => setKvkk(e.target.checked)}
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
              {error && <p className="rounded-lg bg-[#fbeceb] px-3 py-2 text-xs text-rose">{error}</p>}
              {state === 'done' && (
                <p className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold" style={{ background: theme.colors.accentSoft }}>
                  <Check className="h-4 w-4" /> {t('wall.pending')}
                </p>
              )}
              <Button type="submit" full disabled={state === 'busy' || !kvkk} style={{ background: theme.colors.accent }}>
                <Send className="h-4 w-4" /> {state === 'busy' ? '…' : t('wall.send')}
              </Button>
            </form>
          </section>

          {(data?.memories.length || 0) > 0 && (
            <section className="px-5 pb-20">
              <div className="mx-auto max-w-3xl">
                <p className="mb-4 text-center text-[10px] uppercase tracking-[0.3em]" style={{ color: theme.colors.muted }}>Duvardan</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {data!.memories.map((m) => (
                    <div key={m.id} className="overflow-hidden rounded-xl" style={{ background: theme.colors.surface, border: `1px solid ${theme.colors.line}` }}>
                      {m.type === 'video' ? (
                        <video src={m.url} controls className="h-40 w-full object-cover" />
                      ) : m.type === 'image' ? (
                        <img src={m.url} alt="" loading="lazy" className="h-40 w-full object-cover" />
                      ) : null}
                      <div className="p-2.5">
                        <p className="text-[11px] font-semibold">{m.guest_name}</p>
                        {m.message && <p className="mt-0.5 line-clamp-3 text-[11px]" style={{ color: theme.colors.muted }}>{m.message}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}

      <footer className="px-6 py-6 text-center text-[10px] uppercase tracking-[0.25em]" style={{ color: theme.colors.muted }}>
        <span className="inline-flex items-center gap-1.5"><Share2 className="h-3 w-3" /> Polimersoft</span>
      </footer>
    </div>
  );
}

interface PublicWallEvent {
  slug: string;
  brideName: string | null;
  groomName: string | null;
  theme: string;
  allowMemoryWall: boolean;
}
