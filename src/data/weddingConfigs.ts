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
  openingVideoUrl?: string;
  themeStyle: 'gokyuzu' | 'klasik' | 'romantik' | 'botanik';
  timeline: WeddingTimelineItem[];
  gallery: WeddingGalleryItem[];
}

export const defaultWeddingConfigs: Record<string, WeddingConfig> = {
  'kus-civiltisi': {
    slug: 'kus-civiltisi',
    templateId: 'kus-civiltisi',
    templateName: 'Kuş Cıvıltısı',
    heroTagline: 'Cıvıl Cıvıl Bir Aşka Doğru...',
    brideName: 'Ayşe',
    groomName: 'Umut',
    brideParents: 'Fatma & Ali Yılmaz',
    groomParents: 'Aysel & Hasan Demir',
    coupleDisplay: 'Umut & Ayşe',
    invitationText: 'Mavi gökyüzünün altında, cıvıl cıvıl doğanın kucağında hayatlarımızı birleştiriyoruz.',
    weddingDateIso: '2026-09-15T19:30:00',
    dateFormatted: '15 Eylül 2026',
    timeFormatted: '19:30',
    venueName: 'Boğaz Garden Wedding',
    venueAddress: 'Çırağan Cad. No: 42, Beşiktaş / İstanbul',
    city: 'İstanbul / Beşiktaş',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Besiktas+Istanbul+Bogaz+Garden+Wedding',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=1200&auto=format&fit=crop',
    audioUrl: 'https://drive.google.com/file/d/1o3dd7gsUOuxDP339yhzIBE6vhauxiOXZ/view?usp=sharing',
    themeStyle: 'gokyuzu',
    timeline: [
      { year: '2020', title: 'İlk Bakışış' },
      { year: '2025', title: 'Büyük Teklif' },
      { year: '2026', title: 'Düğün Günü' }
    ],
    gallery: [
      { id: 1, url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800&auto=format&fit=crop' },
      { id: 2, url: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=800&auto=format&fit=crop' }
    ]
  },

  'modern': {
    slug: 'modern',
    templateId: 'modern',
    templateName: 'Modern Art Deco',
    heroTagline: 'Lüks & Altın Işıltısında...',
    brideName: 'Selin',
    groomName: 'Kaan',
    brideParents: 'Nevra & Zafer Kaya',
    groomParents: 'Gönül & Turgut Aksoy',
    coupleDisplay: 'Selin & Kaan',
    invitationText: 'Siyah mermer zarafeti ve altın geometrik çizgiler eşliğinde özel gecemize davetlisiniz.',
    weddingDateIso: '2026-10-10T20:00:00',
    dateFormatted: '10 Ekim 2026',
    timeFormatted: '20:00',
    venueName: 'Palazzo Donizetti Ballroom',
    venueAddress: 'Meşrutiyet Cad. No: 55, Beyoğlu / İstanbul',
    city: 'İstanbul / Beyoğlu',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Palazzo+Donizetti+Beyoglu',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=1200&auto=format&fit=crop',
    audioUrl: '',
    themeStyle: 'klasik',
    timeline: [
      { year: '2021', title: 'Karşılaşma' },
      { year: '2025', title: 'Söz & Nişan' },
      { year: '2026', title: 'Lüks Balo' }
    ],
    gallery: [
      { id: 1, url: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800&auto=format&fit=crop' }
    ]
  },

  'cennet-bahcesi': {
    slug: 'cennet-bahcesi',
    templateId: 'cennet-bahcesi',
    templateName: 'Cennet Bahçesi',
    heroTagline: 'Doğanın Bağrında Bir Ömür...',
    brideName: 'Zeynep',
    groomName: 'Burak',
    coupleDisplay: 'Zeynep & Burak',
    invitationText: 'Okaliptüs dalları ve pampas otlarının huzur veren kokusuyla kır düğünümüzde buluşalım.',
    weddingDateIso: '2026-06-20T18:00:00',
    dateFormatted: '20 Haziran 2026',
    timeFormatted: '18:00',
    venueName: 'Green Valley Kır Bahçesi',
    venueAddress: 'Polonezköy Yolu No: 88, Beykoz / İstanbul',
    city: 'İstanbul / Beykoz',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Polonezkoy+Green+Valley',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=1200&auto=format&fit=crop',
    audioUrl: '',
    openingVideoUrl: 'https://drive.google.com/file/d/1fT6yECkcMLBCP47OOPmj3iK55HfGcjDQ/view?usp=drive_link',
    themeStyle: 'botanik',
    timeline: [
      { year: '2022', title: 'Doğa Yürüyüşünde Tanışma' },
      { year: '2026', title: 'Kır Düğünü' }
    ],
    gallery: [
      { id: 1, url: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=800&auto=format&fit=crop' }
    ]
  },

  'sahil-masali': {
    slug: 'sahil-masali',
    templateId: 'sahil-masali',
    templateName: 'Sahil Masalı',
    heroTagline: 'Dalga Sesleri & Gün Batımında...',
    brideName: 'Ece',
    groomName: 'Deniz',
    coupleDisplay: 'Ece & Deniz',
    invitationText: 'Turkuaz denizden mercan rengine bürünen gün batımında mutluluğumuza tanık olun.',
    weddingDateIso: '2026-07-18T19:00:00',
    dateFormatted: '18 Temmuz 2026',
    timeFormatted: '19:00',
    venueName: 'Alaçatı Beach Resort',
    venueAddress: 'Çark Plajı Mevkii, Alaçatı / İzmir',
    city: 'İzmir / Çeşme',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Alacati+Beach+Resort',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=1200&auto=format&fit=crop',
    audioUrl: '',
    themeStyle: 'gokyuzu',
    timeline: [
      { year: '2023', title: 'Sahilde Tanışma' },
      { year: '2026', title: 'Gün Batımı Düğünü' }
    ],
    gallery: []
  },

  'gelinin-ruyasi': {
    slug: 'gelinin-ruyasi',
    templateId: 'gelinin-ruyasi',
    templateName: "Gelin'in Rüyası",
    heroTagline: 'Masalsı Gül Kurusu Düşlerde...',
    brideName: 'Elif',
    groomName: 'Can',
    coupleDisplay: 'Elif & Can',
    invitationText: 'Aşk dolu bir masalın en güzel sayfasını birlikte yazmaya hazırlanıyoruz.',
    weddingDateIso: '2026-09-05T19:30:00',
    dateFormatted: '05 Eylül 2026',
    timeFormatted: '19:30',
    venueName: 'Sait Halim Paşa Yalısı',
    venueAddress: 'Köybaşı Cad. No: 83, Yeniköy / İstanbul',
    city: 'İstanbul / Sarıyer',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Sait+Halim+Pasa+Yalisi',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=1200&auto=format&fit=crop',
    audioUrl: '',
    themeStyle: 'romantik',
    timeline: [],
    gallery: []
  },

  'bogaz-esintisi': {
    slug: 'bogaz-esintisi',
    templateId: 'bogaz-esintisi',
    templateName: 'Boğaz Esintisi',
    heroTagline: 'İstanbul Boğazı\'nın Derinliklerinde...',
    brideName: 'Merve',
    groomName: 'Emre',
    coupleDisplay: 'Merve & Emre',
    invitationText: 'Derin lacivert sular ve Bosphorus ışıltısı eşliğinde unutulmaz düğünümüz.',
    weddingDateIso: '2026-08-22T20:00:00',
    dateFormatted: '22 Ağustos 2026',
    timeFormatted: '20:00',
    venueName: 'Aşiyan Bosphorus Hall',
    venueAddress: 'Bebek Cad. No: 12, Beşiktaş / İstanbul',
    city: 'İstanbul / Beşiktaş',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Asiyan+Bosphorus+Hall',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=1200&auto=format&fit=crop',
    audioUrl: '',
    themeStyle: 'klasik',
    timeline: [],
    gallery: []
  },

  'klasik-davetiye': {
    slug: 'klasik-davetiye',
    templateId: 'klasik-davetiye',
    templateName: 'Klasik Davetiye',
    heroTagline: 'Asil & Zamansız Bir Birliktelik...',
    brideName: 'Gözde',
    groomName: 'Kürşat',
    coupleDisplay: 'Gözde & Kürşat',
    invitationText: 'Geleneksel altın detaylar ve fildişi zarafetiyle nikah törenimize davetlisiniz.',
    weddingDateIso: '2026-10-03T19:00:00',
    dateFormatted: '03 Ekim 2026',
    timeFormatted: '19:00',
    venueName: 'Adile Sultan Sarayı',
    venueAddress: 'Vaniköy Cad. No: 12, Üsküdar / İstanbul',
    city: 'İstanbul / Üsküdar',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Adile+Sultan+Sarayi',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=1200&auto=format&fit=crop',
    audioUrl: '',
    themeStyle: 'klasik',
    timeline: [],
    gallery: []
  },

  'cicek-yagmuru': {
    slug: 'cicek-yagmuru',
    templateId: 'cicek-yagmuru',
    templateName: 'Çiçek Yağmuru',
    heroTagline: 'Baharın Neşeli Renkleriyle...',
    brideName: 'Seda',
    groomName: 'Onur',
    coupleDisplay: 'Seda & Onur',
    invitationText: 'Pembe bahar taçyaprakları süzülürken sevincimizi paylaşmanız dileğiyle.',
    weddingDateIso: '2026-05-30T18:30:00',
    dateFormatted: '30 Mayıs 2026',
    timeFormatted: '18:30',
    venueName: 'Flora Botanik Bahçe',
    venueAddress: 'Ataşehir Bulvarı No: 4, Ataşehir / İstanbul',
    city: 'İstanbul / Ataşehir',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Flora+Botanik+Atasehir',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?q=80&w=1200&auto=format&fit=crop',
    audioUrl: '',
    themeStyle: 'botanik',
    timeline: [],
    gallery: []
  },

  'zeytin-mirasi': {
    slug: 'zeytin-mirasi',
    templateId: 'zeytin-mirasi',
    templateName: 'Zeytin Mirası',
    heroTagline: 'Ege\'nin Ölümsüz Ağaçları Altında...',
    brideName: 'Nilüfer',
    groomName: 'Alper',
    coupleDisplay: 'Nilüfer & Alper',
    invitationText: 'Zeytin dalının bereketi ve Ege rüzgarıyla sevgimizi sonsuzluğa taşıyoruz.',
    weddingDateIso: '2026-09-26T18:00:00',
    dateFormatted: '26 Eylül 2026',
    timeFormatted: '18:00',
    venueName: 'Ayvalık Zeytinli Kır Bahçesi',
    venueAddress: 'Cunda Yolu No: 15, Ayvalık / Balıkesir',
    city: 'Balıkesir / Ayvalık',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Ayvalik+Zeytinli+Kir+Bahcesi',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=1200&auto=format&fit=crop',
    audioUrl: '',
    themeStyle: 'botanik',
    timeline: [],
    gallery: []
  },

  'gul-cesmesi': {
    slug: 'gul-cesmesi',
    templateId: 'gul-cesmesi',
    templateName: 'Gül Çeşmesi',
    heroTagline: 'Saray Zarafetinde Kırmızı Güller...',
    brideName: 'Hande',
    groomName: 'Volkan',
    coupleDisplay: 'Hande & Volkan',
    invitationText: 'Bordo ve kırmızı güllerin tutkulu kokusunda bir ömür mutluluğa ilk adım.',
    weddingDateIso: '2026-11-14T19:30:00',
    dateFormatted: '14 Kasım 2026',
    timeFormatted: '19:30',
    venueName: 'Çırağan Palace Kempinski',
    venueAddress: 'Çırağan Cad. No: 32, Beşiktaş / İstanbul',
    city: 'İstanbul / Beşiktaş',
    mapNavUrl: 'https://www.google.com/maps/search/?api=1&query=Ciragan+Palace+Kempinski',
    heroPhotoUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=1200&auto=format&fit=crop',
    audioUrl: '',
    themeStyle: 'romantik',
    timeline: [],
    gallery: []
  },

  'umut-ayse': {
    slug: 'umut-ayse',
    templateId: 'kus-civiltisi',
    templateName: 'Kuş Cıvıltısı',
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
    audioUrl: 'https://drive.google.com/file/d/1o3dd7gsUOuxDP339yhzIBE6vhauxiOXZ/view?usp=sharing',
    themeStyle: 'gokyuzu',
    timeline: [
      {
        year: '19:00',
        title: 'Karşılama & Kokteyl',
        description: 'Misafirlerimizin hafif müzik eşliğinde salona alınması ve ikramlar.'
      },
      {
        year: '19:45',
        title: 'Gelin & Damat Çıkışı',
        description: 'İlk dansımızla bu özel geceyi başlatıyoruz.'
      },
      {
        year: '20:00',
        title: 'Nikah Merasimi',
        description: 'Bir ömür boyu mutluluğa "Evet" diyeceğimiz o büyük an.'
      },
      {
        year: '20:30',
        title: 'Akşam Yemeği & Eğlence',
        description: 'Sevdiklerimizle birlikte lezzetli bir yemek ve ardından sınırsız eğlence.'
      },
      {
        year: '22:30',
        title: 'Pasta Kesimi',
        description: 'Düğün pastamızın kesilmesi ve tatlı bir kutlama.'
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
