import React, { useState } from 'react';
import { LANGS, useI18n } from '../i18n';

export function LanguageSwitcher({ dark }: { dark?: boolean }) {
  const { lang, setLang } = useI18n();
  const [open, setOpen] = useState(false);
  const current = LANGS.find((l) => l.code === lang) || LANGS[0];

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition-colors ${
          dark ? 'border-white/25 text-white hover:bg-white/10' : 'border-sand bg-white text-ink-soft hover:bg-cream'
        }`}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="text-sm leading-none">{current.flag}</span>
        <span className="uppercase tracking-wide">{current.code}</span>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <ul className="absolute end-0 z-50 mt-1 w-40 overflow-hidden rounded-xl border border-sand bg-white py-1 shadow-lg" role="listbox">
            {LANGS.map((l) => (
              <li key={l.code}>
                <button
                  onClick={() => { setLang(l.code); setOpen(false); }}
                  className={`flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-cream ${l.code === lang ? 'font-bold text-ink' : 'text-ink-soft'}`}
                  role="option"
                  aria-selected={l.code === lang}
                >
                  <span>{l.flag}</span>
                  <span>{l.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
