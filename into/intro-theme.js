/* Polimersoft · Açılış animasyonları — ortak tema ve yardımcılar
   Renk paletleri src/data/themes.ts içindeki 10 temayla birebir aynıdır.
   Her intro dosyası bu dosyayı ve intro-base.css'i kullanır. */
(function () {
  'use strict';

  var PALETTES = {
    'klasik': { bg: '#fbf7ef', surface: '#ffffff', ink: '#2f2620', muted: '#8a7a6b', accent: '#b08d55', accentSoft: '#f0e3cd', line: '#e6d9c5' },
    'bohem': { bg: '#f6efe6', surface: '#fffdf9', ink: '#3d3129', muted: '#94816e', accent: '#b8714f', accentSoft: '#f2e0d3', line: '#e7d8c8' },
    'minimal': { bg: '#ffffff', surface: '#ffffff', ink: '#111827', muted: '#6b7280', accent: '#111827', accentSoft: '#f3f4f6', line: '#e5e7eb' },
    'altin-varak': { bg: '#14110f', surface: '#1d1916', ink: '#f5e6c8', muted: '#b8a48a', accent: '#d4af37', accentSoft: '#2a231b', line: '#3a3128' },
    'cicekli': { bg: '#fdf5f6', surface: '#ffffff', ink: '#4a2f36', muted: '#9c7d84', accent: '#c4736f', accentSoft: '#f9e6e5', line: '#eed8d7' },
    'modern': { bg: '#0f172a', surface: '#162034', ink: '#e9eef6', muted: '#93a3ba', accent: '#8fb8e8', accentSoft: '#1d2a44', line: '#25314a' },
    'romantik': { bg: '#fff8f2', surface: '#ffffff', ink: '#4b372c', muted: '#a08a7c', accent: '#e0a173', accentSoft: '#fdeedd', line: '#f0e0d1' },
    'zeytin': { bg: '#f5f4ec', surface: '#ffffff', ink: '#33392b', muted: '#8b9380', accent: '#6b7f4b', accentSoft: '#e8ecdf', line: '#dfe2d4' },
    'gece-mavisi': { bg: '#0b1b2b', surface: '#112438', ink: '#e6f0f6', muted: '#8aa6bd', accent: '#7fb3d5', accentSoft: '#16304a', line: '#1c3853' },
    'kina': { bg: '#2b0f14', surface: '#3a161c', ink: '#f7e6d8', muted: '#c39b8a', accent: '#d9a15b', accentSoft: '#4a1d24', line: '#552730' }
  };

  function hexToRgb(hex) {
    var h = String(hex || '').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    if (isNaN(n)) return { r: 255, g: 255, b: 255 };
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function luminance(hex) {
    var c = hexToRgb(hex);
    var v = [c.r, c.g, c.b].map(function (x) {
      x /= 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
  }

  function rgba(hex, alpha) {
    var c = hexToRgb(hex);
    return 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + alpha + ')';
  }

  function splitNames(couple) {
    var parts = String(couple || '')
      .split(/\s*(?:&|\+|\bve\b)\s*/i)
      .map(function (p) { return p.trim(); })
      .filter(Boolean);
    return { first: parts[0] || couple || '', second: parts[1] || '', parts: parts };
  }

  function initialsOf(couple) {
    var parts = splitNames(couple).parts;
    if (parts.length >= 2) {
      return (parts[0].charAt(0) + ' & ' + parts[1].charAt(0)).toLocaleUpperCase('tr-TR');
    }
    return (couple || 'P').charAt(0).toLocaleUpperCase('tr-TR');
  }

  /**
   * Sayfa yapılandırmasını kurar. Her intro dosyası kendi varsayılanlarını
   * verir; URL parametreleri (?isim=&tarih=&saat=&tur=&misafir=&tema=&auto=1)
   * bunları geçersiz kılar. CSS değişkenlerini yazar, [data-intro] alanlarını
   * doldurur, open() / replay() davranışını bağlar.
   */
  window.introSetup = function (defaults) {
    defaults = defaults || {};
    var params = new URLSearchParams(window.location.search);
    function pick(key, fallback) {
      var v = params.get(key);
      if (v !== null && v.trim() !== '') return v.trim().slice(0, 80);
      return (fallback || '').trim();
    }

    var cfg = {
      couple: pick('isim', defaults.couple || 'Ayşe & Umut'),
      date: pick('tarih', defaults.date || '15 Eylül 2026'),
      time: pick('saat', defaults.time || '19:30'),
      type: pick('tur', defaults.type || 'Düğün Davetiyesi'),
      guest: pick('misafir', defaults.guest || ''),
      theme: pick('tema', defaults.theme || 'klasik'),
      auto: params.get('auto') === '1'
    };
    if (!PALETTES[cfg.theme]) cfg.theme = 'klasik';
    var pal = PALETTES[cfg.theme];
    var names = splitNames(cfg.couple);
    cfg.first = names.first;
    cfg.second = names.second;
    cfg.initials = initialsOf(cfg.couple);

    var root = document.documentElement;
    root.style.setProperty('--bg', pal.bg);
    root.style.setProperty('--surface', pal.surface);
    root.style.setProperty('--ink', pal.ink);
    root.style.setProperty('--muted', pal.muted);
    root.style.setProperty('--accent', pal.accent);
    root.style.setProperty('--accent-soft', pal.accentSoft);
    root.style.setProperty('--line', pal.line);
    root.style.setProperty('--accent-rgb', Object.values(hexToRgb(pal.accent)).join(','));
    root.style.setProperty('--ink-rgb', Object.values(hexToRgb(pal.ink)).join(','));
    root.style.setProperty('--bg-rgb', Object.values(hexToRgb(pal.bg)).join(','));
    root.setAttribute('data-mode', luminance(pal.bg) < 0.35 ? 'dark' : 'light');
    root.setAttribute('data-theme', cfg.theme);

    var stage = document.querySelector('.intro');
    if (stage) stage.setAttribute('data-theme', cfg.theme);

    var textMap = {
      couple: cfg.couple,
      first: cfg.first,
      second: cfg.second,
      initials: cfg.initials,
      date: cfg.date,
      time: cfg.time,
      datetime: cfg.time ? cfg.date + ' · ' + cfg.time : cfg.date,
      type: cfg.type,
      guest: cfg.guest ? 'Sayın ' + cfg.guest : 'Sizleri aramızda görmekten mutluluk duyarız'
    };
    Array.prototype.forEach.call(document.querySelectorAll('[data-intro]'), function (el) {
      var key = el.getAttribute('data-intro');
      if (key in textMap) el.textContent = textMap[key];
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-intro-guests]'), function (el) {
      el.textContent = cfg.guest ? 'Sayın ' + cfg.guest : '';
      if (!cfg.guest) el.hidden = true;
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-intro-if]'), function (el) {
      var key = el.getAttribute('data-intro-if');
      if (key === 'guest') el.hidden = !cfg.guest;
    });
    if (!cfg.second) {
      Array.prototype.forEach.call(document.querySelectorAll('.amp, [data-second]'), function (el) {
        el.hidden = true;
      });
    }

    document.documentElement.style.setProperty('--dur', (defaults.duration || 3200) + 'ms');

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var doneTimer = null;

    function finish() {
      stage.classList.add('is-done');
      try {
        window.dispatchEvent(new CustomEvent('intro:complete'));
        if (window.parent && window.parent !== window) {
          window.parent.postMessage({ type: 'intro:complete', id: defaults.id || '' }, '*');
        }
      } catch (e) { /* yut */ }
    }

    function open() {
      if (!stage || stage.classList.contains('is-open')) return;
      stage.classList.add('is-open');
      var wait = reduce ? 60 : (defaults.duration || 3200);
      if (doneTimer) clearTimeout(doneTimer);
      doneTimer = setTimeout(finish, wait);
    }

    function replay() {
      if (!stage) return;
      if (doneTimer) clearTimeout(doneTimer);
      stage.classList.remove('is-open');
      stage.classList.remove('is-done');
      // Sınıf kalktıktan sonra yeniden akış: animasyonlar baştan başlar.
      void stage.offsetWidth;
      setTimeout(open, reduce ? 20 : 80);
    }

    var openBtn = document.querySelector('[data-action="open"]');
    if (openBtn) {
      openBtn.addEventListener('click', open);
    }
    Array.prototype.forEach.call(document.querySelectorAll('[data-action="replay"]'), function (btn) {
      btn.addEventListener('click', replay);
    });

    if (cfg.auto) setTimeout(open, reduce ? 80 : 700);

    return { cfg: cfg, palette: pal, stage: stage, open: open, replay: replay, finish: finish, reduce: reduce };
  };
})();
