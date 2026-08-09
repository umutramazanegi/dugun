export interface WeddingTimelineItem {
  year: string;
  title: string;
  description?: string;
  iconName?: string;
}

export interface WeddingGalleryItem {
  id: number | string;
  url: string;
  caption?: string;
  aspectRatio?: 'square' | 'tall' | 'wide';
}

export interface WeddingConfig {
  slug: string;
  templateId?: string;
  templateName?: string;
  heroTagline: string;
  brideName: string;
  groomName: string;
  brideParents?: string;
  groomParents?: string;
  coupleDisplay: string; // e.g. "Umut & Ayşe"
  invitationText: string;
  weddingDateIso: string; // "2026-09-15T19:30:00"
  dateFormatted: string; // "15 Eylül 2026"
  timeFormatted: string; // "19:30"
  venueName: string;
  venueAddress: string;
  kinaDate?: string;
  kinaLocation?: string;
  ibanNumber?: string;
  ibanHolder?: string;
  city: string;
  mapEmbedUrl?: string;
  mapNavUrl: string;
  heroPhotoUrl: string;
  bgImageUrl?: string;
  audioUrl: string;
  themeStyle: 'gokyuzu' | 'klasik' | 'romantik' | 'botanik';
  timeline: WeddingTimelineItem[];
  gallery: WeddingGalleryItem[];
}

export const defaultWeddingConfigs: Record<string, WeddingConfig> = {
  'umut-ayse': {
    slug: 'umut-ayse',
    templateId: 'gokyuzu',
    templateName: 'Gökyüzü & Doğa',
    heroTagline: 'Bir Ömür Boyu Mutluluğa...',
    brideName: 'Ayşe',
    groomName: 'Umut',
    brideParents: 'Fatma & Ali Yılmaz',
    groomParents: 'Aysel & Hasan Demir',
    coupleDisplay: 'Umut & Ayşe',
    invitationText: 'Hayatımızın en güzel başlangıçlarından birine adım atarken, bu mutluluğu sevdiklerimizle paylaşmak istiyoruz. Sizleri de aramızda görmekten onur duyarız.',
    weddingDateIso: '2026-09-15T19:30:00',
    dateFormatted: '15 Eylül 2026',
    timeFormatted: '19:30',
    venueName: 'Boğaz Garden Wedding',
    venueAddress: 'Çırağan Cad. No: 42, Beşiktaş / İstanbul',
    kinaDate: '14 Eylül 2026 - 19:00',
    kinaLocation: 'Lale Sultan Kına Salonu, Beşiktaş / İstanbul',
    ibanNumber: 'TR12 0006 2000 0000 0000 0000 00',
    ibanHolder: 'Umut Demir',
    city: 'İstanbul / Beşiktaş',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Besiktas+Istanbul+Bogaz+Garden+Wedding',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=1200&auto=format&fit=crop',
    bgImageUrl: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?q=80&w=1600&auto=format&fit=crop', // Romantic sky background
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=wedding-piano-113527.mp3',
    themeStyle: 'gokyuzu',
    timeline: [
      {
        year: '2019',
        title: 'İlk Tanışma',
        description: 'Üniversite kampüsünün ilk bahar gününde göz göze geldiğimiz o unutulmaz an.'
      },
      {
        year: '2022',
        title: 'Birlikte İlk Tatilimiz',
        description: 'Ege sahillerinde gün batımını izlerken ortak hayaller kurmaya başladık.'
      },
      {
        year: '2025',
        title: 'Hayatımızın En Güzel Kararı',
        description: 'Gökyüzünün altında, evlilik teklifi ile bir ömür boyu el ele yürümeye söz verdik.'
      },
      {
        year: '2026',
        title: 'Düğünümüz',
        description: 'Siz değerli sevdiklerimizle birlikte bu mutlu anı sonsuzlaştırıyoruz.'
      }
    ],
    gallery: [
      {
        id: 1,
        url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800&auto=format&fit=crop',
        caption: 'Nişan günümüzden tatlı bir anı',
        aspectRatio: 'tall'
      },
      {
        id: 2,
        url: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=800&auto=format&fit=crop',
        caption: 'Sahilde gün batımı çekimi',
        aspectRatio: 'square'
      },
      {
        id: 3,
        url: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=800&auto=format&fit=crop',
        caption: 'Doğa içindeki özel dış çekimimiz',
        aspectRatio: 'tall'
      },
      {
        id: 4,
        url: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=800&auto=format&fit=crop',
        caption: 'Aşk dolu bir tebessüm',
        aspectRatio: 'wide'
      },
      {
        id: 5,
        url: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?q=80&w=800&auto=format&fit=crop',
        caption: 'Sonsuzluğa giden adımlar',
        aspectRatio: 'square'
      },
      {
        id: 6,
        url: 'https://images.unsplash.com/photo-1532712938310-34cb3982ef74?q=80&w=800&auto=format&fit=crop',
        caption: 'Mutluluğumuzun en doğal hali',
        aspectRatio: 'tall'
      }
    ]
  },
  'ayse-mert': {
    slug: 'ayse-mert',
    templateId: 'klasik-davetiye',
    templateName: 'Klasik Davetiye',
    heroTagline: 'Bir Ömür Boyu Mutluluğa...',
    brideName: 'Ayşe',
    groomName: 'Mert',
    coupleDisplay: 'Ayşe & Mert',
    invitationText: 'Bu mutlu günümüzde sizleri de aramızda görmekten onur duyacağız.',
    weddingDateIso: '2026-08-15T19:30:00',
    dateFormatted: '15 Ağustos 2026',
    timeFormatted: '19:30',
    venueName: 'Gülşen Düğün Salonu',
    venueAddress: 'Bağdat Cad. No: 120, Kadıköy / İstanbul',
    city: 'İstanbul / Kadıköy',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Kadıkoy+Gulsun+Dugun+Salonu',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=1200&auto=format&fit=crop',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=wedding-piano-113527.mp3',
    themeStyle: 'klasik',
    timeline: [
      { year: '2020', title: 'Tanışma' },
      { year: '2024', title: 'Söz & Nişan' },
      { year: '2026', title: 'Düğün' }
    ],
    gallery: [
      { id: 1, url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800&auto=format&fit=crop' },
      { id: 2, url: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=800&auto=format&fit=crop' }
    ]
  }
};
