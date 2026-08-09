export interface HandCardModel {
  id: string;
  name: string;
  category: string;
  badge?: string;
  description: string;
  sizes: {
    size: string;
    price: number; // TL per piece
  }[];
  campaignNotice?: string;
  previewImg: string;
  theme: {
    bgClass: string;
    textClass: string;
    accentClass: string;
    borderClass: string;
    fontFamily: string;
    styleType: 'botanical' | 'burgundy_rose' | 'navy_gold' | 'boho_pampas' | 'marble' | 'black_gold';
  };
}

export const handCardModels: HandCardModel[] = [
  {
    id: 'bahce-sage',
    name: 'Bahçe Sage',
    category: 'Botanik & Doğa',
    badge: 'Önerilen',
    description: 'Yeşil okaliptüs ve zeytin dalı yaprak çelengi motifiyle ferah kır düğünleri için özel tasarlanmış QR masa kartı.',
    sizes: [
      { size: '10 × 10 cm', price: 17 },
      { size: '12 × 12 cm', price: 22 }
    ],
    campaignNotice: '1-50 Adet Kampanyalı Sabit Paket Fiyatı',
    previewImg: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?q=80&w=800&auto=format&fit=crop',
    theme: {
      bgClass: 'bg-[#F4F7F4]',
      textClass: 'text-[#2D3B32]',
      accentClass: 'text-[#556B2F]',
      borderClass: 'border-[#8FBC8F]/40',
      fontFamily: 'font-serif',
      styleType: 'botanical'
    }
  },
  {
    id: 'bordo-cicek',
    name: 'Bordo Çiçek',
    category: 'Romantik Çiçekli',
    badge: 'Çok Satan',
    description: 'Derin bordo güller ve pastel çiçek motifli, zarif ve sıcak tonlu masa QR kartı.',
    sizes: [
      { size: '10 × 10 cm', price: 17 },
      { size: '12 × 12 cm', price: 22 }
    ],
    campaignNotice: '1-50 Adet Kampanyalı Sabit Paket Fiyatı',
    previewImg: 'https://images.unsplash.com/photo-1523438885200-e635ba2c371e?q=80&w=800&auto=format&fit=crop',
    theme: {
      bgClass: 'bg-[#FDF8F8]',
      textClass: 'text-[#4A1521]',
      accentClass: 'text-[#8B0000]',
      borderClass: 'border-[#B22222]/30',
      fontFamily: 'font-serif',
      styleType: 'burgundy_rose'
    }
  },
  {
    id: 'lacivert-altin',
    name: 'Lacivert Altın',
    category: 'Lüks & Art Deco',
    badge: 'Premium',
    description: 'Gece lacivert zemin üzerinde göz alıcı altın yaldızlı geometrik çizgilerle tasarlanmış lüks kart.',
    sizes: [
      { size: '10 × 10 cm', price: 17 },
      { size: '12 × 12 cm', price: 22 }
    ],
    campaignNotice: '1-50 Adet Kampanyalı Sabit Paket Fiyatı',
    previewImg: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?q=80&w=800&auto=format&fit=crop',
    theme: {
      bgClass: 'bg-[#0B1325]',
      textClass: 'text-[#F3E5AB]',
      accentClass: 'text-[#D4AF37]',
      borderClass: 'border-[#D4AF37]/60',
      fontFamily: 'font-serif',
      styleType: 'navy_gold'
    }
  },
  {
    id: 'pampa-krem',
    name: 'Boho Pampa',
    category: 'Boho & Vintage',
    description: 'Doğal pampa otları, krem pamuk dokusu ve pastel tonlarıyla rustik düğün konseptleri için harika bir seçenek.',
    sizes: [
      { size: '10 × 10 cm', price: 17 },
      { size: '12 × 12 cm', price: 22 }
    ],
    campaignNotice: '1-50 Adet Kampanyalı Sabit Paket Fiyatı',
    previewImg: 'https://images.unsplash.com/photo-1469334031218-e382a71b716b?q=80&w=800&auto=format&fit=crop',
    theme: {
      bgClass: 'bg-[#FAF5EF]',
      textClass: 'text-[#5C4033]',
      accentClass: 'text-[#C19A6B]',
      borderClass: 'border-[#D2B48C]/40',
      fontFamily: 'font-serif',
      styleType: 'boho_pampas'
    }
  },
  {
    id: 'mermer-elegance',
    name: 'Mermer Elegance',
    category: 'Minimalist Lüks',
    description: 'İnce mermer damarları ve ince varak altın detaylı modern masa kartı.',
    sizes: [
      { size: '10 × 10 cm', price: 17 },
      { size: '12 × 12 cm', price: 22 }
    ],
    campaignNotice: '1-50 Adet Kampanyalı Sabit Paket Fiyatı',
    previewImg: 'https://images.unsplash.com/photo-1494859802809-d069c3b71a8a?q=80&w=800&auto=format&fit=crop',
    theme: {
      bgClass: 'bg-[#F9F9FB]',
      textClass: 'text-[#1F2937]',
      accentClass: 'text-[#B8860B]',
      borderClass: 'border-[#D4AF37]/40',
      fontFamily: 'font-serif',
      styleType: 'marble'
    }
  },
  {
    id: 'siyah-gold',
    name: 'Siyah Gold Asalet',
    category: 'Modern & Şık',
    description: 'Mat siyah zemin ve altın kaligrafi başlıklarıyla şık gece davetlerinin vazgeçilmez seçeneği.',
    sizes: [
      { size: '10 × 10 cm', price: 17 },
      { size: '12 × 12 cm', price: 22 }
    ],
    campaignNotice: '1-50 Adet Kampanyalı Sabit Paket Fiyatı',
    previewImg: 'https://images.unsplash.com/photo-1544124499-58912cbddaad?q=80&w=800&auto=format&fit=crop',
    theme: {
      bgClass: 'bg-[#121212]',
      textClass: 'text-[#F3E5AB]',
      accentClass: 'text-[#E5C158]',
      borderClass: 'border-[#E5C158]/50',
      fontFamily: 'font-serif',
      styleType: 'black_gold'
    }
  }
];
