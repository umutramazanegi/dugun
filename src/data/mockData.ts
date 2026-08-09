export const templates = [
  { id: 'gokyuzu', name: 'Gökyüzü & Doğa', category: 'Romantik / Doğa', color: 'bg-sky-100', imgUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=800&auto=format&fit=crop' },
  { id: 'klasik-davetiye', name: 'Klasik Davetiye', category: 'Klasik', color: 'bg-brand-ivory', imgUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=800&auto=format&fit=crop' },
  { id: 'kus-civiltisi', name: 'Kuş Cıvıltısı', category: 'Doğa', color: 'bg-brand-sage', imgUrl: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?q=80&w=800&auto=format&fit=crop' },
  { id: 'cennet-bahcesi', name: 'Cennet Bahçesi', category: 'Botanik', color: 'bg-green-100', imgUrl: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=800&auto=format&fit=crop' },
  { id: 'sahil-masali', name: 'Sahil Masalı', category: 'Yaz', color: 'bg-blue-50', imgUrl: 'https://images.unsplash.com/photo-1544124499-58912cbddaad?q=80&w=800&auto=format&fit=crop' },
  { id: 'gelinin-ruyasi', name: 'Gelin\'in Rüyası', category: 'Romantik', color: 'bg-brand-rose/20', imgUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800&auto=format&fit=crop' },
  { id: 'bogaz-esintisi', name: 'Boğaz Esintisi', category: 'Modern', color: 'bg-blue-900', imgUrl: 'https://images.unsplash.com/photo-1524317112005-5936ebcb8193?q=80&w=800&auto=format&fit=crop' },
  { id: 'modern', name: 'Modern', category: 'Minimalist', color: 'bg-gray-100', imgUrl: 'https://images.unsplash.com/photo-1494859802809-d069c3b71a8a?q=80&w=800&auto=format&fit=crop' },
  { id: 'cicek-yagmuru', name: 'Çiçek Yağmuru', category: 'Çiçekli', color: 'bg-pink-100', imgUrl: 'https://images.unsplash.com/photo-1523438885200-e635ba2c371e?q=80&w=800&auto=format&fit=crop' },
];

export const reviews = [
  { id: 1, name: 'Zeynep & Burak', rating: 5, text: 'Harika bir deneyimdi! Misafirlerimiz anı duvarına bayıldı, tüm fotoğraflar tek bir yerde toplandı.', source: 'Google' },
  { id: 2, name: 'Ayşe & Mert', rating: 5, text: 'Davetiye tasarımı çok zarifti. RSVP formunu kullanmak organizasyonumuzu çok kolaylaştırdı.', source: 'Instagram' },
  { id: 3, name: 'Elif & Can', rating: 5, text: 'Masa QR kartları çok şıktı. Herkes telefonundan kolayca fotoğraf yükleyebildi, uygulamaya gerek olmaması süper.', source: 'Google' },
  { id: 4, name: 'Selin & Emre', rating: 5, text: 'Düğün gecemizden kalan en güzel hatıra bu dijital albüm oldu. Kesinlikle tam paketi öneriyorum!', source: 'Google' },
];

export const pricingPackages = [
  {
    id: 'dijital-davetiye',
    name: 'Dijital Davetiye',
    price: '650 TL',
    description: 'Sadece dijital davetiye. Baskı yok.',
    features: ['Animasyonlu davetiye', 'Geri sayım ve konum', 'RSVP Katılım Formu', 'WhatsApp share link', 'Tasarım bizden'],
    recommended: false,
  },
  {
    id: 'dijital-ani',
    name: 'Dijital + Anı Albümü',
    price: '850 TL',
    description: 'Davetiye + Misafir fotoğraf & video',
    features: ['Uygulamasız fotoğraf/video yükleme', 'Canlı anı albümü / duvarı', 'Tüm davetiye özellikleri', 'Yönetim paneli'],
    recommended: false,
  },
  {
    id: 'tam-paket',
    name: 'Tam Paket',
    price: '2.000 TL',
    description: '1-50 QR Kart + Dijital + Anı Duvarı',
    features: ['Fiziksel Masa QR Kartları', 'Özel tasarım fiziksel baskı', 'Tüm dijital ve anı albümü özellikleri', 'Aynı Gün Kurulum'],
    recommended: true,
  }
];

export const memoryWallPosts = [
  { id: 1, guestName: 'Ayşe Teyze', type: 'text', content: 'Bir ömür boyu mutluluklar dilerim canım çocuklarım!', timestamp: '2 saat önce' },
  { id: 2, guestName: 'Can', type: 'image', content: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800&auto=format&fit=crop', timestamp: '3 saat önce' },
  { id: 3, guestName: 'Zeynep', type: 'image', content: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=800&auto=format&fit=crop', timestamp: '5 saat önce' },
  { id: 4, guestName: 'Kuzenler', type: 'text', content: 'En kötü gününüz böyle olsun! Harika bir düğün.', timestamp: '1 saat önce' },
  { id: 5, guestName: 'Mehmet Amca', type: 'image', content: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=800&auto=format&fit=crop', timestamp: '30 dk önce' },
];
