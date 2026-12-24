// Curated catalogue of invitation opening animations. Kept as plain data so the
// database seed, the public API and the landing gallery agree on one list.

export interface IntroCategorySeed {
  id: string;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
}

export interface IntroVideoSeed {
  slug: string;
  category: string;
  title: string;
  description: string;
  tone: 'light' | 'dark';
  duration: number;
  sort_order: number;
}

export const INTRO_CATEGORIES: IntroCategorySeed[] = [
  {
    id: 'intro-cat-acik',
    slug: 'acik-tonlar',
    name: 'Açık Tonlar',
    description: 'Krem, fildişi, pudra ve şeftali tonlarında gündüz açılışları.',
    sort_order: 1,
  },
  {
    id: 'intro-cat-koyu',
    slug: 'koyu-tonlar',
    name: 'Koyu Tonlar',
    description: 'Gece, altın varak ve bakır parıltılı dramatik açılışlar.',
    sort_order: 2,
  },
];

export const INTRO_VIDEOS: IntroVideoSeed[] = [
  { slug: 'fildisi', category: 'acik-tonlar', title: 'Fildişi', description: 'Krem ve fildişi tonlarında, sıcak ışıklı klasik karşılama.', tone: 'light', duration: 5.041667, sort_order: 1 },
  { slug: 'kum', category: 'acik-tonlar', title: 'Kum', description: 'Kum ve kahve tonlarında doğal, toprak dokulu açılış.', tone: 'light', duration: 4.041667, sort_order: 2 },
  { slug: 'safak', category: 'acik-tonlar', title: 'Şafak', description: 'Karanlıktan aydınlığa açılan krem ışık.', tone: 'light', duration: 5.541667, sort_order: 3 },
  { slug: 'sade-beyaz', category: 'acik-tonlar', title: 'Sade Beyaz', description: 'Beyaz zemin ve grafit çizgilerle sade bir başlangıç.', tone: 'light', duration: 3.041667, sort_order: 4 },
  { slug: 'ten', category: 'acik-tonlar', title: 'Ten', description: 'Sıcak ten ve şeftali tonlarında yumuşak akış.', tone: 'light', duration: 5.041667, sort_order: 5 },
  { slug: 'zeytin', category: 'acik-tonlar', title: 'Zeytin', description: 'Adaçayı ve zeytin yeşilinin huzurlu hâli.', tone: 'light', duration: 4.041667, sort_order: 6 },
  { slug: 'zeytin-2', category: 'acik-tonlar', title: 'Zeytin II', description: 'Zeytin açılışının ikinci kopyası; aynı akışın yedek varyantı.', tone: 'light', duration: 4.041667, sort_order: 7 },
  { slug: 'krem', category: 'acik-tonlar', title: 'Krem', description: 'Yumuşak krem ve altın dokunuşlar.', tone: 'light', duration: 5.041667, sort_order: 8 },
  { slug: 'tas', category: 'acik-tonlar', title: 'Taş', description: 'Taş ve taupe tonlarında sakin bir açılış.', tone: 'light', duration: 6, sort_order: 9 },
  { slug: 'adacayi', category: 'acik-tonlar', title: 'Adaçayı', description: 'Yeşilin en yumuşak tonu.', tone: 'light', duration: 4.041667, sort_order: 10 },
  { slug: 'pudra', category: 'acik-tonlar', title: 'Pudra', description: 'Pudra pembesi, romantik çizgiler.', tone: 'light', duration: 5.083333, sort_order: 11 },
  { slug: 'terracotta', category: 'acik-tonlar', title: 'Terracotta', description: 'Kiremit ve gül tonlarında sıcak bir yorum.', tone: 'light', duration: 4.041667, sort_order: 12 },
  { slug: 'zeytin-bahcesi', category: 'acik-tonlar', title: 'Zeytin Bahçesi', description: 'Zeytin yeşilinin ikinci, daha ferah yorumu.', tone: 'light', duration: 4.041667, sort_order: 13 },
  { slug: 'kina', category: 'koyu-tonlar', title: 'Kına & Bakır', description: 'Koyu zemin üzerinde bakır parıltısı.', tone: 'dark', duration: 4.041667, sort_order: 14 },
  { slug: 'gece-mavisi', category: 'koyu-tonlar', title: 'Gece Mavisi', description: 'Derin petrol mavisi, sakin ve asil.', tone: 'dark', duration: 5.041667, sort_order: 15 },
  { slug: 'altin-varak', category: 'koyu-tonlar', title: 'Altın Varak', description: 'Siyah üzerine altın; gösterişli bir karşılama.', tone: 'dark', duration: 4.041667, sort_order: 16 },
  { slug: 'gece', category: 'koyu-tonlar', title: 'Gece', description: 'Neredeyse siyah; dramatik ve net.', tone: 'dark', duration: 5.041667, sort_order: 17 },
];

export const INTRO_VIDEO_URL = (slug: string) => `/videos/intros/${slug}.mp4`;
export const INTRO_POSTER_URL = (slug: string) => `/videos/intros/posters/${slug}.jpg`;
