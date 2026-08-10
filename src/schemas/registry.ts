import { SchemaConfig } from './types';

export const schemaRegistry: Record<string, SchemaConfig> = {
  // SCHEMA 1: Kuş Cıvıltısı (Bird Chirp & Sky Theme)
  'kus-civiltisi': {
    id: 'kus-civiltisi',
    name: 'Kuş Cıvıltısı',
    category: 'Doğa',
    colors: {
      primary: '#D4AF37',       // Soft gold accent
      secondary: '#87CEEB',     // Sky blue
      background: '#87CEEB',    // Sky blue background
      surface: '#FFFFFF',       // Cloud white surface
      text: '#1A3A3A',          // Deep teal text
      textMuted: '#3B6B6B',     // Muted teal
      accent: '#FFD700',        // Bright gold
      overlay: 'rgba(26, 58, 58, 0.4)', // Deep teal 40%
      cardBg: 'rgba(255, 255, 255, 0.92)',
      cardBorder: 'rgba(212, 175, 55, 0.3)',
      buttonBg: '#1A3A3A',
      buttonText: '#FFFFFF',
    },
    typography: {
      headingFont: "'Playfair Display', serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      scriptFont: "'Great Vibes', cursive",
      headingSize: '3.5rem',
      bodySize: '1rem',
      letterSpacing: '0.04em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:ital,wght@0,400;0,600;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap'
      ]
    },
    background: {
      type: 'animated-sky',
      overlayOpacity: 0.3,
      overlayColor: '#1A3A3A',
      animatedCss: true,
    },
    animations: {
      entranceType: 'cloud-float',
      entranceDuration: '0.8s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: '3d-flip',
      parallaxLayers: true,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'bird-chirp',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #87CEEB 0%, #E0F6FF 50%, #D4AF37 100%)',
      miniAnimation: 'clouds-drifting',
      iconRepresentation: 'Bird',
      dominantColors: ['#87CEEB', '#FFFFFF', '#D4AF37', '#1A3A3A'],
      description: 'Süzülen bulutlar, gökyüzünde uçan martılar ve tatlı kuş cıvıltıları ile büyüleyici doğa davetiyesi.',
    }
  },

  // SCHEMA 2: Modern Art Deco
  'modern': {
    id: 'modern',
    name: 'Modern Art Deco',
    category: 'Minimalist',
    colors: {
      primary: '#C9A961',       // Luxury Art Deco Gold
      secondary: '#F4E1D2',     // Soft blush accent
      background: '#1A1A1A',    // Obsidian / Onyx black
      surface: '#242424',       // Charcoal card surface
      text: '#F5F5DC',          // Cream text
      textMuted: '#C5C5B5',     // Soft muted cream
      accent: '#E6C687',        // Light gold shimmer
      overlay: 'rgba(26, 26, 26, 0.85)',
      cardBg: 'rgba(36, 36, 36, 0.95)',
      cardBorder: 'rgba(201, 169, 97, 0.4)',
      buttonBg: '#C9A961',
      buttonText: '#1A1A1A',
    },
    typography: {
      headingFont: "'Cinzel', serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      scriptFont: "'Cinzel', serif",
      headingSize: '3.2rem',
      bodySize: '0.95rem',
      letterSpacing: '0.12em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700;800&family=Plus+Jakarta+Sans:wght@300;400;500;600&display=swap'
      ]
    },
    background: {
      type: 'art-deco',
      overlayOpacity: 0.8,
      overlayColor: '#1A1A1A',
      animatedCss: true,
    },
    animations: {
      entranceType: 'geometric-wipe',
      entranceDuration: '0.9s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: 'split-reveal',
      parallaxLayers: false,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'soft-chime',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #1A1A1A 0%, #2A2A2A 60%, #C9A961 100%)',
      miniAnimation: 'gold-lines-drawing',
      iconRepresentation: 'Sparkles',
      dominantColors: ['#F5F5DC', '#1A1A1A', '#C9A961', '#F4E1D2'],
      description: 'Lüks mermer dokusu, altın geometrik çizgiler ve şık Art Deco serifiyle modern zarafet.',
    }
  },

  // SCHEMA 3: Rustik Kır Düğünü
  'cennet-bahcesi': {
    id: 'cennet-bahcesi',
    name: 'Rustik Kır Düğünü',
    category: 'Botanik',
    colors: {
      primary: '#9CAF88',       // Sage green
      secondary: '#E2725B',     // Terracotta
      background: '#FAF3E0',    // Cream / Linen
      surface: '#FFFFFF',       // Soft white
      text: '#4A3B32',          // Deep rustic brown
      textMuted: '#6B5B52',     // Earthy muted brown
      accent: '#E2725B',        // Terracotta highlight
      overlay: 'rgba(74, 59, 50, 0.5)',
      cardBg: 'rgba(255, 255, 255, 0.94)',
      cardBorder: 'rgba(156, 175, 136, 0.4)',
      buttonBg: '#9CAF88',
      buttonText: '#FFFFFF',
    },
    typography: {
      headingFont: "'Caveat', cursive",
      bodyFont: "'Merriweather', serif",
      scriptFont: "'Caveat', cursive",
      headingSize: '3.8rem',
      bodySize: '0.95rem',
      letterSpacing: '0.02em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Caveat:wght@500;700&family=Merriweather:ital,wght@0,300;0,400;1,300&display=swap'
      ]
    },
    background: {
      type: 'rustic-wood',
      overlayOpacity: 0.2,
      overlayColor: '#FAF3E0',
      animatedCss: true,
    },
    animations: {
      entranceType: 'vine-grow',
      entranceDuration: '1.0s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: 'wax-seal',
      parallaxLayers: true,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'acoustic',
      openingVideoUrl: 'https://drive.google.com/file/d/1fT6yECkcMLBCP47OOPmj3iK55HfGcjDQ/view?usp=drive_link',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #FAF3E0 0%, #9CAF88 50%, #E2725B 100%)',
      miniAnimation: 'leaves-swirling',
      iconRepresentation: 'TreePine',
      dominantColors: ['#9CAF88', '#E2725B', '#FAF3E0', '#6B4423'],
      description: 'Sıcak ahşap dokusu, kurutulmuş okaliptüs yaprakları ve pampas otlarıyla doğal kır düğünü havası.',
    }
  },

  // SCHEMA 4: Sahil Gün Batımı
  'sahil-masali': {
    id: 'sahil-masali',
    name: 'Sahil Gün Batımı',
    category: 'Yaz',
    colors: {
      primary: '#FF7F50',       // Coral orange
      secondary: '#40E0D0',     // Turquoise
      background: '#001F3F',    // Sunset Navy
      surface: 'rgba(255, 255, 255, 0.95)',
      text: '#001F3F',          // Navy text
      textMuted: '#3A5A7A',     // Muted ocean
      accent: '#F4A460',        // Sandy gold
      overlay: 'rgba(0, 31, 63, 0.6)',
      cardBg: 'rgba(255, 255, 255, 0.92)',
      cardBorder: 'rgba(64, 224, 208, 0.4)',
      buttonBg: '#FF7F50',
      buttonText: '#FFFFFF',
    },
    typography: {
      headingFont: "'Quicksand', sans-serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      scriptFont: "'Sacramento', cursive",
      headingSize: '3.2rem',
      bodySize: '1rem',
      letterSpacing: '0.06em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Quicksand:wght@400;600;700&family=Sacramento&family=Plus+Jakarta+Sans:wght@300;400;500;600&display=swap'
      ]
    },
    background: {
      type: 'sunset-gradient',
      overlayOpacity: 0.4,
      overlayColor: '#001F3F',
      animatedCss: true,
    },
    animations: {
      entranceType: 'wave-bottom',
      entranceDuration: '0.8s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: 'wave-ripple',
      parallaxLayers: true,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'wave-sound',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #40E0D0 0%, #FF7F50 50%, #001F3F 100%)',
      miniAnimation: 'waves-rippling',
      iconRepresentation: 'Waves',
      dominantColors: ['#40E0D0', '#FF7F50', '#F4A460', '#001F3F'],
      description: 'Turkuaz denizden mercan turuncusuna dönen büyüleyici gün batımı gradyanı ve su dalga efektleri.',
    }
  },

  // SCHEMA 5: Klasik Davetiye
  'klasik-davetiye': {
    id: 'klasik-davetiye',
    name: 'Klasik Davetiye',
    category: 'Klasik',
    colors: {
      primary: '#C5A059',       // Classic Gold
      secondary: '#FAF8F5',     // Ivory
      background: '#FAF8F5',    // Rich Ivory
      surface: '#FFFFFF',       // Clean White
      text: '#2C302E',          // Slate Dark
      textMuted: '#5F6360',     // Muted Slate
      accent: '#D4AF37',        // Bright Gold
      overlay: 'rgba(44, 48, 46, 0.4)',
      cardBg: '#FFFFFF',
      cardBorder: 'rgba(197, 160, 89, 0.3)',
      buttonBg: '#C5A059',
      buttonText: '#FFFFFF',
    },
    typography: {
      headingFont: "'Cormorant Garamond', serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      scriptFont: "'Tangerine', cursive",
      headingSize: '3.6rem',
      bodySize: '1rem',
      letterSpacing: '0.08em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Tangerine:wght@700&family=Plus+Jakarta+Sans:wght@300;400;500&display=swap'
      ]
    },
    background: {
      type: 'classic-gold',
      overlayOpacity: 0.2,
      overlayColor: '#C5A059',
      animatedCss: true,
    },
    animations: {
      entranceType: 'fade-slide',
      entranceDuration: '0.7s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: 'classic-fold',
      parallaxLayers: false,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'soft-chime',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #FAF8F5 0%, #F0EBE1 60%, #C5A059 100%)',
      miniAnimation: 'gold-shimmer',
      iconRepresentation: 'Crown',
      dominantColors: ['#C5A059', '#FAF8F5', '#2C302E', '#D4AF37'],
      description: 'Koyu altın varak detaylar, fildişi zemin ve zamansız tipografi ile asil geleneksel tasarım.',
    }
  },

  // SCHEMA 6: Gelin'in Rüyası
  'gelinin-ruyasi': {
    id: 'gelinin-ruyasi',
    name: "Gelin'in Rüyası",
    category: 'Romantik',
    colors: {
      primary: '#D8A49B',       // Soft Dusty Rose
      secondary: '#FFF0F3',     // Rosewater
      background: '#FFF5F6',    // Pastel Pink Aura
      surface: '#FFFFFF',       // Pure White
      text: '#4A2E35',          // Deep Rose Wood
      textMuted: '#7A545D',     // Soft Rose Gray
      accent: '#E8B4AC',        // Rose Gold Accent
      overlay: 'rgba(74, 46, 53, 0.4)',
      cardBg: 'rgba(255, 255, 255, 0.95)',
      cardBorder: 'rgba(216, 164, 155, 0.35)',
      buttonBg: '#D8A49B',
      buttonText: '#FFFFFF',
    },
    typography: {
      headingFont: "'Alex Brush', cursive",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      scriptFont: "'Alex Brush', cursive",
      headingSize: '4.0rem',
      bodySize: '0.95rem',
      letterSpacing: '0.03em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Alex+Brush&family=Plus+Jakarta+Sans:wght@300;400;500;600&display=swap'
      ]
    },
    background: {
      type: 'rose-romance',
      overlayOpacity: 0.25,
      overlayColor: '#D8A49B',
      animatedCss: true,
    },
    animations: {
      entranceType: 'rose-bloom',
      entranceDuration: '0.9s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: '3d-flip',
      parallaxLayers: true,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'soft-chime',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #FFF5F6 0%, #D8A49B 60%, #4A2E35 100%)',
      miniAnimation: 'petals-falling',
      iconRepresentation: 'Heart',
      dominantColors: ['#D8A49B', '#FFF0F3', '#4A2E35', '#E8B4AC'],
      description: 'Gül kurusu tonları, masalsı taçyaprak süzülüşleri ve romantik kaligrafi ile hayallerdeki aura.',
    }
  },

  // SCHEMA 7: Boğaz Esintisi
  'bogaz-esintisi': {
    id: 'bogaz-esintisi',
    name: 'Boğaz Esintisi',
    category: 'Modern',
    colors: {
      primary: '#1E3A8A',       // Royal Bosphorus Navy
      secondary: '#60A5FA',     // Sky Blue Accent
      background: '#0F172A',    // Midnight Slate
      surface: '#1E293B',       // Deep Navy Card
      text: '#F8FAFC',          // Crisp White Text
      textMuted: '#94A3B8',     // Muted Blue-Gray
      accent: '#38BDF8',        // Electric Aqua
      overlay: 'rgba(15, 23, 42, 0.8)',
      cardBg: 'rgba(30, 41, 59, 0.95)',
      cardBorder: 'rgba(96, 165, 250, 0.3)',
      buttonBg: '#2563EB',
      buttonText: '#FFFFFF',
    },
    typography: {
      headingFont: "'Montserrat', sans-serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      scriptFont: "'Playfair Display', serif",
      headingSize: '3.2rem',
      bodySize: '1rem',
      letterSpacing: '0.1em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Montserrat:wght@600;700;800&family=Playfair+Display:ital@1&family=Plus+Jakarta+Sans:wght@300;400;500&display=swap'
      ]
    },
    background: {
      type: 'navy-sea',
      overlayOpacity: 0.7,
      overlayColor: '#0F172A',
      animatedCss: true,
    },
    animations: {
      entranceType: 'fade-slide',
      entranceDuration: '0.8s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: 'split-reveal',
      parallaxLayers: true,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'wave-sound',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 50%, #38BDF8 100%)',
      miniAnimation: 'water-ripples',
      iconRepresentation: 'Compass',
      dominantColors: ['#1E3A8A', '#60A5FA', '#0F172A', '#38BDF8'],
      description: 'İstanbul Boğazı\'nın derin lacivert suları ve modern marin stiliyle görkemli tasarım.',
    }
  },

  // SCHEMA 8: Çiçek Yağmuru
  'cicek-yagmuru': {
    id: 'cicek-yagmuru',
    name: 'Çiçek Yağmuru',
    category: 'Çiçekli',
    colors: {
      primary: '#DB2777',       // Vivid Orchid Pink
      secondary: '#FCE7F3',     // Soft Pink
      background: '#FD2E80',    // Soft Magenta Glow
      surface: '#FFFFFF',
      text: '#831843',          // Deep Magenta Text
      textMuted: '#9D174D',
      accent: '#F472B6',
      overlay: 'rgba(131, 24, 67, 0.4)',
      cardBg: 'rgba(255, 255, 255, 0.95)',
      cardBorder: 'rgba(219, 39, 119, 0.25)',
      buttonBg: '#DB2777',
      buttonText: '#FFFFFF',
    },
    typography: {
      headingFont: "'Parisienne', cursive",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      scriptFont: "'Parisienne', cursive",
      headingSize: '3.8rem',
      bodySize: '0.95rem',
      letterSpacing: '0.04em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Parisienne&family=Plus+Jakarta+Sans:wght@300;400;500;600&display=swap'
      ]
    },
    background: {
      type: 'botanical-garden',
      overlayOpacity: 0.2,
      overlayColor: '#FD2E80',
      animatedCss: true,
    },
    animations: {
      entranceType: 'rose-bloom',
      entranceDuration: '0.8s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: '3d-flip',
      parallaxLayers: true,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'bird-chirp',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #FCE7F3 0%, #F472B6 50%, #DB2777 100%)',
      miniAnimation: 'petals-falling',
      iconRepresentation: 'Flower2',
      dominantColors: ['#DB2777', '#FCE7F3', '#831843', '#F472B6'],
      description: 'Renkli bahar çiçeklerinin süzüldüğü, neşeli ve coşkulu botanik davetiye.',
    }
  },

  // SCHEMA 9: Zeytin Mirasi
  'zeytin-mirasi': {
    id: 'zeytin-mirasi',
    name: 'Zeytin Mirası',
    category: 'Doğal',
    colors: {
      primary: '#3F6212',       // Olive Green
      secondary: '#ECF3E8',     // Light Olive Tint
      background: '#F7F9F5',    // Soft Olive Ivory
      surface: '#FFFFFF',
      text: '#1E293B',          // Charcoal
      textMuted: '#475569',
      accent: '#84CC16',        // Fresh Olive Lime
      overlay: 'rgba(63, 98, 18, 0.4)',
      cardBg: 'rgba(255, 255, 255, 0.95)',
      cardBorder: 'rgba(63, 98, 18, 0.3)',
      buttonBg: '#3F6212',
      buttonText: '#FFFFFF',
    },
    typography: {
      headingFont: "'Cormorant Garamond', serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      scriptFont: "'Dancing Script', cursive",
      headingSize: '3.4rem',
      bodySize: '0.95rem',
      letterSpacing: '0.06em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@600;700&family=Dancing+Script:wght@700&family=Plus+Jakarta+Sans:wght@300;400;500&display=swap'
      ]
    },
    background: {
      type: 'olive-legacy',
      overlayOpacity: 0.25,
      overlayColor: '#3F6212',
      animatedCss: true,
    },
    animations: {
      entranceType: 'vine-grow',
      entranceDuration: '0.8s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: 'wax-seal',
      parallaxLayers: true,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'acoustic',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #F7F9F5 0%, #ECF3E8 50%, #3F6212 100%)',
      miniAnimation: 'leaves-swirling',
      iconRepresentation: 'Leaf',
      dominantColors: ['#3F6212', '#ECF3E8', '#1E293B', '#84CC16'],
      description: 'Ege\'nin zeytin dalları, ölümsüz sevgiyi simgeleyen bereketli ve yalın Ege teması.',
    }
  },

  // SCHEMA 10: Gül Çeşmesi
  'gul-cesmesi': {
    id: 'gul-cesmesi',
    name: 'Gül Çeşmesi',
    category: 'Romantik',
    colors: {
      primary: '#BE123C',       // Crimson Rose Red
      secondary: '#FFE4E6',     // Pale Rose
      background: '#FFF1F2',    // Warm Rose Tint
      surface: '#FFFFFF',
      text: '#4C0519',          // Deep Burgundy
      textMuted: '#881337',
      accent: '#FB7185',        // Bright Coral Pink
      overlay: 'rgba(76, 5, 25, 0.45)',
      cardBg: 'rgba(255, 255, 255, 0.95)',
      cardBorder: 'rgba(190, 18, 60, 0.3)',
      buttonBg: '#BE123C',
      buttonText: '#FFFFFF',
    },
    typography: {
      headingFont: "'Playfair Display', serif",
      bodyFont: "'Plus Jakarta Sans', sans-serif",
      scriptFont: "'Great Vibes', cursive",
      headingSize: '3.6rem',
      bodySize: '1rem',
      letterSpacing: '0.04em',
      fontImports: [
        'https://fonts.googleapis.com/css2?family=Great+Vibes&family=Playfair+Display:ital,wght@0,600;1,400&family=Plus+Jakarta+Sans:wght@300;400;500&display=swap'
      ]
    },
    background: {
      type: 'rose-romance',
      overlayOpacity: 0.3,
      overlayColor: '#BE123C',
      animatedCss: true,
    },
    animations: {
      entranceType: 'rose-bloom',
      entranceDuration: '0.85s',
      scrollEffects: true,
      hoverEffects: true,
    },
    interactions: {
      envelopeOpen: '3d-flip',
      parallaxLayers: true,
      clickReactions: true,
      soundEnabled: true,
      soundType: 'soft-chime',
    },
    preview: {
      thumbnailGradient: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 50%, #BE123C 100%)',
      miniAnimation: 'petals-falling',
      iconRepresentation: 'Sparkle',
      dominantColors: ['#BE123C', '#FFE4E6', '#4C0519', '#FB7185'],
      description: 'Derin bordo ve kırmızı güllerin eşlik ettiği tutkulu ve geleneksel saray zarafeti.',
    }
  }
};

export const defaultSchemaId = 'kus-civiltisi';

export function getSchemaConfig(schemaId?: string): SchemaConfig {
  if (schemaId && schemaRegistry[schemaId]) {
    return schemaRegistry[schemaId];
  }
  // Try matching partial aliases
  if (schemaId === 'gokyuzu') return schemaRegistry['kus-civiltisi'];
  if (schemaId === 'klasik') return schemaRegistry['klasik-davetiye'];
  if (schemaId === 'romantik') return schemaRegistry['gelinin-ruyasi'];
  if (schemaId === 'botanik') return schemaRegistry['cennet-bahcesi'];

  return schemaRegistry[defaultSchemaId];
}
