export const templates = [
  { id: 'klasik-davetiye', name: 'Klasik Davetiye', category: 'Klasik', color: 'bg-brand-ivory', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=800&auto=format&fit=crop', font: 'font-serif', cardStyle: 'rounded-sm border border-brand-gold/30 shadow-sm', titleStyle: 'text-brand-gold uppercase tracking-widest text-lg' },
  { id: 'kus-civiltisi', name: 'Kuş Cıvıltısı', category: 'Doğa', color: 'bg-brand-sage', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1522673607200-164d1b6ce486?q=80&w=800&auto=format&fit=crop', font: 'font-sans', cardStyle: 'rounded-3xl border-0 shadow-xl bg-gradient-to-b from-brand-sage/10 to-white', titleStyle: 'text-brand-slate text-2xl font-bold' },
  { id: 'cennet-bahcesi', name: 'Cennet Bahçesi', category: 'Botanik', color: 'bg-green-100', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800&auto=format&fit=crop', font: 'font-serif italic', cardStyle: 'rounded-tl-[40px] rounded-br-[40px] shadow-md border-2 border-green-800/10', titleStyle: 'text-green-900 text-xl' },
  { id: 'sahil-masali', name: 'Sahil Masalı', category: 'Yaz', color: 'bg-blue-50', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?q=80&w=800&auto=format&fit=crop', font: 'font-sans tracking-wide', cardStyle: 'rounded-xl shadow-lg shadow-blue-900/5', titleStyle: 'text-blue-900 font-light text-xl uppercase' },
  { id: 'gelinin-ruyasi', name: 'Gelin\'in Rüyası', category: 'Romantik', color: 'bg-brand-rose/20', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?q=80&w=800&auto=format&fit=crop', font: 'font-serif font-medium', cardStyle: 'rounded-full px-4 pb-8 pt-4 shadow-sm border border-brand-rose/30', titleStyle: 'text-brand-rose text-lg text-center mt-4' },
  { id: 'bogaz-esintisi', name: 'Boğaz Esintisi', category: 'Modern', color: 'bg-blue-900', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1544124499-58912cbddaad?q=80&w=800&auto=format&fit=crop', font: 'font-sans font-bold uppercase', cardStyle: 'rounded-none border-b-4 border-blue-900 shadow-md', titleStyle: 'text-blue-900 text-xl tracking-tight' },
  { id: 'modern', name: 'Modern', category: 'Minimalist', color: 'bg-gray-100', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?q=80&w=800&auto=format&fit=crop', font: 'font-mono', cardStyle: 'rounded-lg border border-gray-200 shadow-none bg-gray-50', titleStyle: 'text-gray-800 text-base uppercase tracking-widest' },
  { id: 'cicek-yagmuru', name: 'Çiçek Yağmuru', category: 'Çiçekli', color: 'bg-pink-100', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1465495976277-4387d4b0b4c6?q=80&w=800&auto=format&fit=crop', font: 'font-serif italic', cardStyle: 'rounded-2xl shadow-pink-900/10 shadow-lg border border-pink-100', titleStyle: 'text-pink-800 text-2xl font-medium' },
  { id: 'zeytin-mirasi', name: 'Zeytin Mirası', category: 'Doğal', color: 'bg-green-800', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?q=80&w=800&auto=format&fit=crop', font: 'font-serif tracking-widest', cardStyle: 'rounded-md shadow-sm bg-[#F9F6F0] border-l-4 border-green-800', titleStyle: 'text-green-900 text-lg uppercase' },
  { id: 'gul-cesmesi', name: 'Gül Çeşmesi', category: 'Romantik', color: 'bg-rose-100', videoUrl: '', imgUrl: 'https://images.unsplash.com/photo-1518049362265-d5b2a6467637?q=80&w=800&auto=format&fit=crop', font: 'font-serif font-bold', cardStyle: 'rounded-[2rem] shadow-xl border-4 border-white', titleStyle: 'text-rose-900 text-xl font-black' },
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
