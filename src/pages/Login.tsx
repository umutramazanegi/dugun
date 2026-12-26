import React, { useEffect, useState } from 'react';
import { ArrowLeft, Check, Heart, Mail, ShieldCheck, Sparkles } from 'lucide-react';
import { useI18n } from '../i18n';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Captcha } from '../components/Captcha';
import { Button, Input, Label, cn } from '../components/ui';
import { navigate } from '../lib/router';
import { api } from '../lib/api';

const OAUTH_ERROR_KEYS: Record<string, string> = {
  disabled: 'login.googleErrDisabled',
  denied: 'login.googleErrDenied',
  state: 'login.googleErrState',
  token: 'login.googleErrToken',
  email: 'login.googleErrEmail',
  inactive: 'login.googleErrInactive',
  signup: 'login.googleErrSignup',
  license: 'login.googleErrLicense',
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z" />
      <path fill="#34A853" d="M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z" />
      <path fill="#FBBC05" d="M3.97 10.72A5.4 5.4 0 0 1 3.69 9c0-.6.1-1.18.28-1.72V4.95H.96A9 9 0 0 0 0 9c0 1.45.35 2.82.96 4.05l3.01-2.33z" />
      <path fill="#EA4335" d="M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58C13.46.9 11.43 0 9 0A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z" />
    </svg>
  );
}

export function Login() {
  const { t } = useI18n();
  const [oauthErrorCode] = useState(() => new URLSearchParams(window.location.search).get('oauth_error'));
  const oauthErrorMessage = oauthErrorCode ? t(OAUTH_ERROR_KEYS[oauthErrorCode] || 'login.googleErrGeneric') : '';
  const kvkkNoteParts = t('login.googleKvkk').split('{kvkk}');
  const [mode, setMode] = useState<'login' | 'register'>(() => (window.location.search.includes('register=1') ? 'register' : 'login'));
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [form, setForm] = useState({ username: '', email: '', password: '', name: '' });
  const [kind, setKind] = useState<'couple' | 'agency'>('couple');
  const [code, setCode] = useState('');
  const [captcha, setCaptcha] = useState({ id: '', answer: '', token: '' });
  const [captchaReset, setCaptchaReset] = useState(0);
  const [kvkk, setKvkk] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => { document.title = 'Giriş · Polimersoft'; }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setInfo(''); setBusy(true);
    try {
      if (mode === 'login') {
        const res = await api.post<{ role: string }>('/auth/login', { ...form, captchaId: captcha.id, captcha: captcha.answer, turnstileToken: captcha.token });
        navigate(res.role === 'super_admin' ? '/super-admin' : '/panel');
      } else {
        if (!kvkk) {
          setError("KVKK Aydınlatma Metni'ni okuduğunuzu işaretlemeniz gerekir.");
          return;
        }
        const res = await api.post<{ verified?: boolean; pending?: boolean; devCode?: string }>('/auth/register', {
          username: form.username, email: form.email, password: form.password, name: form.name, kind, kvkk, marketing,
          captchaId: captcha.id, captcha: captcha.answer, turnstileToken: captcha.token,
        });
        if (res.verified) { navigate('/panel'); return; }
        setStep('otp');
        setInfo(res.devCode ? `Geliştirme kodu: ${res.devCode}` : 'E-postanıza gönderilen kodu girin.');
      }
    } catch (err) {
      const e2 = err as Error & { code?: string };
      if (e2.code === 'EMAIL_UNVERIFIED') {
        setStep('otp');
        setInfo('E-posta doğrulaması gerekiyor. Kodu girin veya tekrar gönderin.');
      } else setError(e2.message);
      setCaptchaReset((n) => n + 1);
    } finally { setBusy(false); }
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setBusy(true);
    try {
      await api.post('/auth/verify', { username: form.username, code });
      navigate('/panel');
    } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  };

  const resend = async () => {
    setError('');
    try {
      const res = await api.post<{ devCode?: string; verified?: boolean }>('/auth/resend', { username: form.username });
      if (res.verified) { navigate('/panel'); return; }
      setInfo(res.devCode ? `Geliştirme kodu: ${res.devCode}` : 'Yeni kod gönderildi.');
    } catch (err) { setError((err as Error).message); }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: invitation preview */}
      <div className="relative hidden overflow-hidden lg:block">
        <img src="/covers/couple-laughing.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/50 via-ink/65 to-ink/90" />
        <div className="relative flex h-full flex-col justify-between p-10 text-ivory">
          <a href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ivory/15 backdrop-blur"><Heart className="h-4 w-4" /></span>
            <span className="font-display text-lg font-semibold">Polimersoft</span>
          </a>

          <div className="max-w-md">
            <p className="text-[10px] uppercase tracking-[0.35em] text-gold-soft">Dijital davetiye</p>
            <h2 className="mt-4 font-display text-4xl font-light leading-tight">
              Bir davetiye <span className="italic">kaç kişi</span> tarafından açıldı, biliyor musunuz?
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-ivory/75">
              Kağıt davetiye elde kalır. Dijital davetiye ise kimin açtığını, kimin geleceğini ve ne kadar fotoğraf biriktiğini gösterir.
            </p>
            <ul className="mt-6 space-y-2.5">
              {['Anlık katılım bildirimi', 'Masa planı ve davetli listesi', 'Masalardaki QR ile anı duvarı', '10 zarif tema, 5 dil'].map((x) => (
                <li key={x} className="flex items-center gap-2 text-sm text-ivory/85"><Check className="h-4 w-4 text-gold-soft" /> {x}</li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur">
            <div className="flex items-center justify-between">
              <p className="font-display text-lg text-ivory">Ayşe & Umut</p>
              <span className="rounded-full bg-white/10 px-2 py-0.5 text-[9px] uppercase tracking-wider text-ivory/80">15 Eylül 2026</span>
            </div>
            <div className="mt-3 flex gap-2 text-[10px]">
              <span className="rounded-lg bg-white/10 px-2 py-1 text-ivory/85">124 katılım</span>
              <span className="rounded-lg bg-white/10 px-2 py-1 text-ivory/85">38 fotoğraf</span>
              <span className="rounded-lg bg-white/10 px-2 py-1 text-ivory/85">12 masa</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right: form */}
      <div className="flex flex-col bg-ivory">
        <div className="flex items-center justify-between px-5 py-4">
          <button onClick={() => navigate('/')} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-ink-soft hover:text-ink">
            <ArrowLeft className="h-4 w-4 rtl-flip" /> {t('common.back')}
          </button>
          <LanguageSwitcher />
        </div>

        <div className="flex flex-1 items-center justify-center px-5 pb-12">
          <div className="w-full max-w-sm fade-in">
            <div className="mb-7 lg:hidden">
              <a href="/" className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-ink text-ivory"><Heart className="h-4 w-4" /></span>
                <span className="font-display text-lg font-semibold text-ink">Polimersoft</span>
              </a>
            </div>

            {step === 'form' ? (
              <>
                <h1 className="font-display text-3xl font-light tracking-tight text-ink">
                  {mode === 'login' ? t('login.title') : 'Davetiyenizi oluşturun'}
                </h1>
                <p className="mt-1.5 text-sm text-ink-soft">{mode === 'login' ? t('login.sub') : '7 gün ücretsiz. Kart istemiyoruz.'}</p>

                {oauthErrorMessage && (
                  <p className="mt-4 rounded-lg bg-[#fbeceb] px-3 py-2 text-xs font-medium text-rose">{oauthErrorMessage}</p>
                )}

                <a
                  href="/api/auth/google"
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full border border-sand bg-white px-7 py-3.5 text-base font-semibold text-ink shadow-sm transition-all hover:bg-cream focus:outline-none focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2"
                >
                  <GoogleIcon /> {t('login.google')}
                </a>
                <p className="mt-2 text-center text-[11px] leading-relaxed text-muted">
                  {kvkkNoteParts[0]}
                  <a href="/kvkk" target="_blank" rel="noreferrer" className="font-medium text-ink underline underline-offset-2">
                    {t('legal.kvkk')}
                  </a>
                  {kvkkNoteParts[1] ?? ''}
                </p>

                <div className="my-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-muted">
                  <span className="h-px flex-1 bg-sand" />
                  {t('login.or')}
                  <span className="h-px flex-1 bg-sand" />
                </div>

                {mode === 'register' && (
                  <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-cream p-1">
                    {([
                      ['couple', 'Çift / bireysel'],
                      ['agency', 'Salon / ajans'],
                    ] as const).map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setKind(k)}
                        className={cn('rounded-lg px-2 py-2 text-[11px] font-semibold transition', kind === k ? 'bg-white text-ink shadow-sm' : 'text-ink-soft')}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}

                <form onSubmit={submit} className="mt-5 space-y-3.5">
                  <div>
                    <Label>{t('login.username')}</Label>
                    <Input value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required autoComplete="username" placeholder="ayse-umut" />
                  </div>
                  {mode === 'register' && (
                    <>
                      <div>
                        <Label>{t('login.name')}</Label>
                        <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ayşe & Umut Düğünü" />
                      </div>
                      <div>
                        <Label>{t('login.email')}</Label>
                        <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required autoComplete="email" placeholder="ornek@eposta.com" />
                      </div>
                    </>
                  )}
                  <div>
                    <Label>{t('login.password')}</Label>
                    <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={mode === 'register' ? 8 : undefined} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} placeholder="••••••••" />
                  </div>
                  <Captcha onChange={(v) => setCaptcha(v)} resetSignal={captchaReset} />

                  {error && <p className="rounded-lg bg-[#fbeceb] px-3 py-2 text-xs font-medium text-rose">{error}</p>}
                  {info && <p className="rounded-lg bg-cream px-3 py-2 text-xs font-medium text-ink-soft">{info}</p>}

                  {mode === 'register' && (
                    <>
                      <label className="flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
                        <input type="checkbox" checked={kvkk} onChange={(e) => setKvkk(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 rounded border-sand accent-[#c2a173]" />
                        <span>
                          <a href="/kvkk" target="_blank" rel="noreferrer" className="font-medium text-ink underline underline-offset-2">KVKK Aydınlatma Metni</a>&apos;ni okudum, aydınlatıldım.
                        </span>
                      </label>
                      <label className="flex items-start gap-2 text-xs leading-relaxed text-ink-soft">
                        <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 rounded border-sand accent-[#c2a173]" />
                        <span>Ürün, kampanya ve duyurular hakkında e-posta veya SMS ile bilgilendirilmek istiyorum. Bu izni dilediğim zaman geri alabileceğimi biliyorum.</span>
                      </label>
                    </>
                  )}
                  <Button type="submit" full size="lg" disabled={busy}>
                    {busy ? t('common.loading') : mode === 'login' ? t('login.btn') : t('login.register')}
                  </Button>
                </form>

                <p className="mt-4 text-center text-xs text-ink-soft">
                  {mode === 'login' ? (
                    <button onClick={() => { setMode('register'); setError(''); }} className="font-semibold text-ink hover:underline">{t('login.toRegister')}</button>
                  ) : (
                    <button onClick={() => { setMode('login'); setError(''); }} className="font-semibold text-ink hover:underline">{t('login.toLogin')}</button>
                  )}
                </p>
                <p className="mt-5 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted">
                  <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> {t('login.terms')}
                </p>
              </>
            ) : (
              <>
                <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-cream text-gold"><Mail className="h-5 w-5" /></div>
                <h1 className="font-display text-2xl font-light text-ink">{t('login.otpTitle')}</h1>
                <p className="mt-1.5 text-sm text-ink-soft">{t('login.otpSub')}</p>
                <form onSubmit={verify} className="mt-5 space-y-3.5">
                  <div>
                    <Label>Doğrulama kodu</Label>
                    <Input value={code} onChange={(e) => setCode(e.target.value)} required inputMode="numeric" maxLength={6} placeholder="123456" className="text-center font-mono text-lg tracking-[0.45em]" />
                    <p className="mt-1.5 text-[11px] leading-relaxed text-muted">
                      E-posta gelmediyse spam / gereksiz klasörünü kontrol etmeyi unutmayın.
                    </p>
                  </div>
                  {error && <p className="rounded-lg bg-[#fbeceb] px-3 py-2 text-xs font-medium text-rose">{error}</p>}
                  {info && <p className="rounded-lg bg-cream px-3 py-2 text-xs font-medium text-ink-soft">{info}</p>}
                  <Button type="submit" full size="lg" disabled={busy}>{busy ? t('common.loading') : t('login.verify')}</Button>
                  <Button type="button" variant="ghost" full onClick={resend}>{t('login.resend')}</Button>
                </form>
              </>
            )}

            <p className="mt-8 flex items-center justify-center gap-1.5 text-[10px] uppercase tracking-[0.2em] text-muted">
              <Sparkles className="h-3 w-3" /> Polimersoft
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
