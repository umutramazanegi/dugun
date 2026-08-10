export type BackgroundType = 
  | 'animated-sky' 
  | 'art-deco' 
  | 'rustic-wood' 
  | 'sunset-gradient' 
  | 'classic-gold' 
  | 'botanical-garden' 
  | 'navy-sea' 
  | 'rose-romance' 
  | 'olive-legacy';

export type EnvelopeInteractionType = 
  | '3d-flip' 
  | 'split-reveal' 
  | 'wax-seal' 
  | 'wave-ripple' 
  | 'classic-fold';

export type EntranceAnimationType = 
  | 'cloud-float' 
  | 'geometric-wipe' 
  | 'vine-grow' 
  | 'wave-bottom' 
  | 'fade-slide' 
  | 'rose-bloom';

export type SoundType = 
  | 'bird-chirp' 
  | 'soft-chime' 
  | 'wave-sound' 
  | 'acoustic' 
  | 'none';

export interface SchemaThemeColors {
  primary: string;       // Accent / Brand color e.g. #D4AF37
  secondary: string;     // Secondary color e.g. #87CEEB
  background: string;    // Main container background e.g. #87CEEB or #1A1A1A
  surface: string;       // Card / Section background e.g. #FFFFFF or #2A2A2A
  text: string;          // Main text color e.g. #0F2C32 or #F5F5DC
  textMuted: string;     // Subtitle / Muted text e.g. #3A5F65
  accent: string;        // Highlight color e.g. #FFD700
  overlay: string;       // Envelope / backdrop overlay rgba or hex
  cardBg: string;        // Background for cards/containers
  cardBorder: string;    // Border color for cards
  buttonBg: string;      // CTA button background
  buttonText: string;    // CTA button text
}

export interface SchemaTypography {
  headingFont: string;   // e.g. 'Cinzel', serif
  bodyFont: string;      // e.g. 'Inter', sans-serif
  scriptFont: string;    // e.g. 'Great Vibes', cursive
  headingSize: string;   // e.g. '3.5rem'
  bodySize: string;      // e.g. '1rem'
  letterSpacing: string; // e.g. '0.05em'
  fontImports: string[]; // Google Font URLs or font names to load
}

export interface SchemaBackground {
  type: BackgroundType;
  source?: string;
  overlayOpacity: number;
  overlayColor: string;
  animatedCss: boolean;
}

export interface SchemaAnimations {
  entranceType: EntranceAnimationType;
  entranceDuration: string;
  scrollEffects: boolean;
  hoverEffects: boolean;
}

export interface SchemaInteractions {
  envelopeOpen: EnvelopeInteractionType;
  parallaxLayers: boolean;
  clickReactions: boolean;
  soundEnabled: boolean;
  soundType: SoundType;
  openingVideoUrl?: string;
}

export interface SchemaPreview {
  thumbnailGradient: string;
  miniAnimation: string;
  iconRepresentation: string;
  dominantColors: string[];
  description: string;
}

export interface SchemaConfig {
  id: string;
  name: string;
  category: string;
  colors: SchemaThemeColors;
  typography: SchemaTypography;
  background: SchemaBackground;
  animations: SchemaAnimations;
  interactions: SchemaInteractions;
  preview: SchemaPreview;
  openingVideoUrl?: string;
}
