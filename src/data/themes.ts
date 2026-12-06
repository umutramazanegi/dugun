// Visual tokens for every invitation theme. Kept as plain data so both the
// landing gallery and the public invitation render exactly the same look.

export interface Theme {
  id: string;
  name: string;
  tagline: string;
  mood: string;
  premium: boolean;
  colors: {
    bg: string;
    surface: string;
    ink: string;
    muted: string;
    accent: string;
    accentSoft: string;
    line: string;
  };
  fonts: { display: string; body: string; script: string };
  /** Hero overlay gradient layered over the cover photo. */
  overlay: string;
  ornament: 'classic' | 'minimal' | 'floral' | 'geo' | 'star';
  /** Small preview swatch trio for gallery cards. */
  swatch: [string, string, string];
}

export const THEMES: Theme[] = [
  {
    id: 'klasik',
    name: 'Klasik',
    tagline: 'Zamansız zarafet',
    mood: 'Fildişi & altın',
    premium: false,
    colors: { bg: '#fbf7ef', surface: '#ffffff', ink: '#2f2620', muted: '#8a7a6b', accent: '#b08d55', accentSoft: '#f0e3cd', line: '#e6d9c5' },
    fonts: { display: '"Cormorant Garamond", Georgia, serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(47,38,32,0.15) 0%, rgba(47,38,32,0.45) 55%, rgba(47,38,32,0.82) 100%)',
    ornament: 'classic',
    swatch: ['#fbf7ef', '#b08d55', '#2f2620'],
  },
  {
    id: 'bohem',
    name: 'Bohem',
    tagline: 'Kır havası',
    mood: 'Kum & terracotta',
    premium: false,
    colors: { bg: '#f6efe6', surface: '#fffdf9', ink: '#3d3129', muted: '#94816e', accent: '#b8714f', accentSoft: '#f2e0d3', line: '#e7d8c8' },
    fonts: { display: '"Cormorant Garamond", Georgia, serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(61,49,41,0.12) 0%, rgba(61,49,41,0.42) 50%, rgba(61,49,41,0.85) 100%)',
    ornament: 'floral',
    swatch: ['#f6efe6', '#b8714f', '#3d3129'],
  },
  {
    id: 'minimal',
    name: 'Minimal',
    tagline: 'Sade ve net',
    mood: 'Beyaz & grafit',
    premium: true,
    colors: { bg: '#ffffff', surface: '#ffffff', ink: '#111827', muted: '#6b7280', accent: '#111827', accentSoft: '#f3f4f6', line: '#e5e7eb' },
    fonts: { display: '"Plus Jakarta Sans", sans-serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(17,24,39,0.35) 0%, rgba(17,24,39,0.55) 45%, rgba(17,24,39,0.9) 100%)',
    ornament: 'minimal',
    swatch: ['#ffffff', '#111827', '#9ca3af'],
  },
  {
    id: 'altin-varak',
    name: 'Altın Varak',
    tagline: 'Gösterişli dokunuş',
    mood: 'Gece & altın',
    premium: true,
    colors: { bg: '#14110f', surface: '#1d1916', ink: '#f5e6c8', muted: '#b8a48a', accent: '#d4af37', accentSoft: '#2a231b', line: '#3a3128' },
    fonts: { display: '"Playfair Display", Georgia, serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(10,8,7,0.25) 0%, rgba(10,8,7,0.6) 50%, rgba(10,8,7,0.92) 100%)',
    ornament: 'star',
    swatch: ['#14110f', '#d4af37', '#f5e6c8'],
  },
  {
    id: 'cicekli',
    name: 'Çiçekli',
    tagline: 'Romantik bahçe',
    mood: 'Pudra & gül',
    premium: true,
    colors: { bg: '#fdf5f6', surface: '#ffffff', ink: '#4a2f36', muted: '#9c7d84', accent: '#c4736f', accentSoft: '#f9e6e5', line: '#eed8d7' },
    fonts: { display: '"Cormorant Garamond", Georgia, serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(74,47,54,0.1) 0%, rgba(74,47,54,0.4) 50%, rgba(74,47,54,0.82) 100%)',
    ornament: 'floral',
    swatch: ['#fdf5f6', '#c4736f', '#4a2f36'],
  },
  {
    id: 'modern',
    name: 'Modern',
    tagline: 'Çağdaş çizgiler',
    mood: 'Lacivert & kireç',
    premium: true,
    colors: { bg: '#0f172a', surface: '#162034', ink: '#e9eef6', muted: '#93a3ba', accent: '#8fb8e8', accentSoft: '#1d2a44', line: '#25314a' },
    fonts: { display: '"Plus Jakarta Sans", sans-serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(15,23,42,0.3) 0%, rgba(15,23,42,0.65) 50%, rgba(15,23,42,0.94) 100%)',
    ornament: 'geo',
    swatch: ['#0f172a', '#8fb8e8', '#e9eef6'],
  },
  {
    id: 'romantik',
    name: 'Romantik',
    tagline: 'Yumuşak ışık',
    mood: 'Şeftali & krem',
    premium: true,
    colors: { bg: '#fff8f2', surface: '#ffffff', ink: '#4b372c', muted: '#a08a7c', accent: '#e0a173', accentSoft: '#fdeedd', line: '#f0e0d1' },
    fonts: { display: '"Cormorant Garamond", Georgia, serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(75,55,44,0.08) 0%, rgba(75,55,44,0.38) 50%, rgba(75,55,44,0.8) 100%)',
    ornament: 'classic',
    swatch: ['#fff8f2', '#e0a173', '#4b372c'],
  },
  {
    id: 'zeytin',
    name: 'Zeytin',
    tagline: 'Ege esintisi',
    mood: 'Zeytin & taş',
    premium: true,
    colors: { bg: '#f5f4ec', surface: '#ffffff', ink: '#33392b', muted: '#8b9380', accent: '#6b7f4b', accentSoft: '#e8ecdf', line: '#dfe2d4' },
    fonts: { display: '"Cormorant Garamond", Georgia, serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(51,57,43,0.12) 0%, rgba(51,57,43,0.42) 50%, rgba(51,57,43,0.85) 100%)',
    ornament: 'floral',
    swatch: ['#f5f4ec', '#6b7f4b', '#33392b'],
  },
  {
    id: 'gece-mavisi',
    name: 'Gece Mavisi',
    tagline: 'Derin ve sakin',
    mood: 'Gece & yıldız',
    premium: true,
    colors: { bg: '#0b1b2b', surface: '#112438', ink: '#e6f0f6', muted: '#8aa6bd', accent: '#7fb3d5', accentSoft: '#16304a', line: '#1c3853' },
    fonts: { display: '"Cormorant Garamond", Georgia, serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(11,27,43,0.25) 0%, rgba(11,27,43,0.6) 50%, rgba(11,27,43,0.93) 100%)',
    ornament: 'star',
    swatch: ['#0b1b2b', '#7fb3d5', '#e6f0f6'],
  },
  {
    id: 'kina',
    name: 'Kına',
    tagline: 'Geleneksel sıcaklık',
    mood: 'Bordo & bakır',
    premium: true,
    colors: { bg: '#2b0f14', surface: '#3a161c', ink: '#f7e6d8', muted: '#c39b8a', accent: '#d9a15b', accentSoft: '#4a1d24', line: '#552730' },
    fonts: { display: '"Playfair Display", Georgia, serif', body: '"Plus Jakarta Sans", sans-serif', script: '"Cormorant Garamond", Georgia, serif' },
    overlay: 'linear-gradient(180deg, rgba(43,15,20,0.3) 0%, rgba(43,15,20,0.65) 50%, rgba(43,15,20,0.94) 100%)',
    ornament: 'star',
    swatch: ['#2b0f14', '#d9a15b', '#f7e6d8'],
  },
];

export const themeById = (id: string | null | undefined): Theme => THEMES.find((t) => t.id === id) || THEMES[0];

export const EVENT_TYPE_LABEL: Record<string, string> = {
  dugun: 'Düğün',
  nisan: 'Nişan',
  kina: 'Kına',
  sunnet: 'Sünnet',
  nikah: 'Nikâh',
};

/** Local cover photos shipped with the project. */
export const COVER_IMAGES = [
  '/covers/couple-laughing.jpg',
  '/covers/first-dance.jpg',
  '/covers/guests-cheering.jpg',
  '/covers/olive-table.jpg',
];
