import React, { useCallback, useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { Input } from './ui';

export function Captcha({ onChange }: { onChange: (id: string, answer: string) => void }) {
  const { t } = useI18n();
  const [svg, setSvg] = useState('');
  const [id, setId] = useState('');
  const [answer, setAnswer] = useState('');

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/captcha', { credentials: 'include' });
      const data = await res.json();
      setId(data.id);
      setSvg(data.svg);
      setAnswer('');
      onChange(data.id, '');
    } catch {
      setSvg('');
    }
  }, [onChange]);

  useEffect(() => { refresh(); /* eslint-disable-next-line */ }, []);

  return (
    <div>
      <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">{t('login.captcha')}</label>
      <div className="flex items-center gap-2.5">
        <div className="overflow-hidden rounded-xl border border-sand" dangerouslySetInnerHTML={{ __html: svg }} aria-hidden="true" />
        <button type="button" onClick={refresh} className="rounded-full p-2 text-muted hover:bg-cream" title="Yenile" aria-label="Kodu yenile">↻</button>
        <Input
          value={answer}
          onChange={(e) => { setAnswer(e.target.value); onChange(id, e.target.value); }}
          placeholder="Kod"
          autoComplete="off"
          required
          className="max-w-[110px] text-center font-mono tracking-[0.2em] uppercase"
        />
      </div>
    </div>
  );
}
