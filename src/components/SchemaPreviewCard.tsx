import { useState } from 'react';
import { SchemaConfig } from '../schemas/types';
import { Eye, CheckCircle, Sparkles, Bird, Waves, Leaf, Flower2, Compass, Crown, Heart } from 'lucide-react';

interface SchemaPreviewCardProps {
  key?: string | number;
  config: SchemaConfig;
  isSelected?: boolean;
  onSelect?: () => void;
  onPreview?: () => void;
}

export function SchemaPreviewCard({
  config,
  isSelected = false,
  onSelect,
  onPreview
}: SchemaPreviewCardProps) {
  const [isHovered, setIsHovered] = useState(false);

  const { colors, typography, preview } = config;

  // Icon mapping
  const renderIcon = () => {
    switch (preview.iconRepresentation) {
      case 'Bird': return <Bird className="w-4 h-4 text-sky-600" />;
      case 'Waves': return <Waves className="w-4 h-4 text-teal-600" />;
      case 'Leaf': return <Leaf className="w-4 h-4 text-emerald-600" />;
      case 'Flower2': return <Flower2 className="w-4 h-4 text-pink-600" />;
      case 'Compass': return <Compass className="w-4 h-4 text-blue-600" />;
      case 'Crown': return <Crown className="w-4 h-4 text-amber-600" />;
      case 'Heart': return <Heart className="w-4 h-4 text-rose-600" />;
      default: return <Sparkles className="w-4 h-4 text-amber-500" />;
    }
  };

  return (
    <div 
      className={`group overflow-hidden flex flex-col justify-between bg-white rounded-3xl border transition-all duration-500 hover:-translate-y-1 hover:shadow-2xl ${
        isSelected ? 'border-2 border-brand-slate shadow-lg ring-2 ring-brand-slate/20' : 'border-gray-200/80 shadow-sm'
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* CARD TOP MINIATURE REAL PREVIEW */}
      <div className="relative aspect-[4/5] overflow-hidden rounded-t-3xl select-none">
        
        {/* MINIATURE THEME CANVAS */}
        <div 
          className="absolute inset-0 p-4 flex flex-col justify-between text-center transition-transform duration-700 group-hover:scale-105"
          style={{ background: preview.thumbnailGradient }}
        >
          {/* Category Badge & Icon */}
          <div className="flex items-center justify-between">
            <span className="bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[10px] font-bold tracking-wider uppercase text-gray-800 shadow-sm flex items-center gap-1">
              {renderIcon()} {config.category}
            </span>

            {/* Micro Animation Active Indicator */}
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
            </span>
          </div>

          {/* REAL SCHEMA MINI CONTENT RENDERING */}
          <div className="my-auto py-2 z-10">
            <div 
              className="text-xs uppercase tracking-[0.25em] font-semibold mb-1 opacity-80"
              style={{ color: colors.text }}
            >
              NİŞAN & DÜĞÜN
            </div>
            
            <h3 
              className="text-2xl sm:text-3xl font-serif tracking-tight mb-1"
              style={{ 
                color: colors.text,
                fontFamily: typography.scriptFont || typography.headingFont 
              }}
            >
              Umut & Ayşe
            </h3>

            <p 
              className="text-[10px] uppercase tracking-widest font-medium opacity-90"
              style={{ color: colors.textMuted }}
            >
              15 EYLÜL 2026
            </p>
          </div>

          {/* SCHEMA TEASER ANIMATION OVERLAY ON HOVER */}
          <div className={`absolute inset-0 pointer-events-none transition-opacity duration-500 ${isHovered ? 'opacity-100' : 'opacity-40'}`}>
            {/* Theme 1: Flying Mini Birds */}
            {preview.miniAnimation === 'clouds-drifting' && (
              <div className="absolute inset-0">
                <div className="absolute top-4 left-[-20%] animate-mini-bird">
                  <Bird className="w-5 h-5 text-white/80" />
                </div>
              </div>
            )}

            {/* Theme 2: Gold Lines Draw */}
            {preview.miniAnimation === 'gold-lines-drawing' && (
              <svg className="w-full h-full stroke-amber-300/80 fill-none" strokeWidth="1">
                <rect x="10" y="10" width="calc(100% - 20px)" height="calc(100% - 20px)" className="animate-dash" />
              </svg>
            )}

            {/* Theme 3: Leaves Swirling */}
            {preview.miniAnimation === 'leaves-swirling' && (
              <div className="absolute bottom-2 right-2 animate-leaf-spin">
                <Leaf className="w-6 h-6 text-emerald-800/60" />
              </div>
            )}

            {/* Theme 4: Waves Rippling */}
            {preview.miniAnimation === 'waves-rippling' && (
              <div className="absolute bottom-0 left-0 right-0 h-8 opacity-60">
                <Waves className="w-full h-full text-teal-900 animate-wave-small" />
              </div>
            )}
          </div>

          {/* Dominant Color Palette Chips */}
          <div className="flex items-center justify-center gap-1.5 z-10 pt-1">
            {preview.dominantColors.map((hex, i) => (
              <span 
                key={i} 
                className="w-3.5 h-3.5 rounded-full border border-white/40 shadow-xs"
                style={{ backgroundColor: hex }}
                title={`Renk: ${hex}`}
              />
            ))}
          </div>

        </div>

      </div>

      {/* CARD BODY CONTENT & ACTION BUTTONS */}
      <div className="p-4 bg-white flex flex-col gap-2 rounded-b-3xl">
        <div className="mb-1">
          <h4 className="font-serif text-lg font-bold text-gray-900 flex items-center justify-between">
            <span>{config.name}</span>
            <span className="text-[10px] text-gray-400 font-sans font-normal uppercase tracking-wider">{config.category}</span>
          </h4>
          <p className="text-xs text-gray-500 font-light line-clamp-2 mt-0.5 leading-relaxed">
            {preview.description}
          </p>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100">
          <button 
            type="button"
            onClick={onPreview}
            className="py-2.5 px-3 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-800 border border-gray-200 font-medium text-xs text-center transition-all flex items-center justify-center gap-1 shadow-2xs"
          >
            <Eye className="w-3.5 h-3.5 text-gray-600" /> İncele
          </button>
          
          <button 
            type="button"
            onClick={onSelect}
            className={`py-2.5 px-3 rounded-xl font-medium text-xs text-center transition-all flex items-center justify-center gap-1 shadow-2xs ${
              isSelected 
                ? 'bg-brand-slate text-white' 
                : 'bg-brand-gold hover:bg-brand-gold-light text-white'
            }`}
          >
            <CheckCircle className="w-3.5 h-3.5" />
            {isSelected ? '✓ Seçildi' : 'Seç'}
          </button>
        </div>
      </div>

      <style>{`
        @keyframes miniBird {
          0% { transform: translateX(0) translateY(0); }
          100% { transform: translateX(250px) translateY(-30px); }
        }
        .animate-mini-bird {
          animation: miniBird 4s linear infinite;
        }

        @keyframes leafSpin {
          0%, 100% { transform: rotate(0deg) scale(1); }
          50% { transform: rotate(20deg) scale(1.1); }
        }
        .animate-leaf-spin {
          animation: leafSpin 3s ease-in-out infinite;
        }

        @keyframes waveSmall {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(-15px); }
        }
        .animate-wave-small {
          animation: waveSmall 3s ease-in-out infinite;
        }

        @keyframes dash {
          to {
            stroke-dashoffset: 100;
          }
        }
        .animate-dash {
          stroke-dasharray: 10;
          animation: dash 5s linear infinite;
        }
      `}</style>

    </div>
  );
}
