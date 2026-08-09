import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { HandCardModel } from "../data/handCardModels";
import { Heart, Camera, Globe, Instagram, Sparkles } from "lucide-react";

interface HandCardRendererProps {
  model: HandCardModel;
  brideName: string;
  groomName: string;
  qrUrl: string;
  customNote?: string;
  websiteUrl?: string;
  instagramHandle?: string;
  size?: '10x10' | '12x12' | 'A6';
  className?: string;
}

export function HandCardRenderer({
  model,
  brideName,
  groomName,
  qrUrl,
  customNote = "Çektiğiniz fotoğraf ve videoları aşağıdaki QR kodu okutarak bize gönderebilirsiniz.",
  websiteUrl = "dugun.polimersoft.com",
  instagramHandle = "@polimersoftcom",
  size = '10x10',
  className = ""
}: HandCardRendererProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');

  useEffect(() => {
    if (qrUrl) {
      QRCode.toDataURL(qrUrl, {
        width: 320,
        margin: 1,
        color: {
          dark: model.theme.styleType === 'navy_gold' || model.theme.styleType === 'black_gold' ? '#0F172A' : '#1E293B',
          light: '#FFFFFF'
        }
      })
      .then(url => setQrDataUrl(url))
      .catch(err => console.error("QR Code Error:", err));
    }
  }, [qrUrl, model]);

  const isDark = model.theme.styleType === 'navy_gold' || model.theme.styleType === 'black_gold';

  return (
    <div 
      className={`relative overflow-hidden rounded-3xl shadow-2xl transition-all border flex flex-col justify-between items-center text-center p-6 sm:p-7 ${model.theme.bgClass} ${model.theme.borderClass} ${className}`}
      style={{
        aspectRatio: size === '10x10' || size === '12x12' ? '1 / 1' : '1 / 1.41',
        minHeight: '350px'
      }}
    >
      {/* Background Image if uploaded custom model */}
      {model.previewImg && model.previewImg.startsWith('data:image') && (
        <div className="absolute inset-0 z-0 opacity-20 bg-cover bg-center pointer-events-none" style={{ backgroundImage: `url(${model.previewImg})` }} />
      )}

      {/* Background Soft Glow / Texture Accents */}
      <div className={`absolute -top-16 -right-16 w-36 h-36 rounded-full blur-3xl pointer-events-none ${isDark ? 'bg-[#D4AF37]/15' : 'bg-amber-500/10'}`} />
      <div className={`absolute -bottom-16 -left-16 w-36 h-36 rounded-full blur-3xl pointer-events-none ${isDark ? 'bg-[#D4AF37]/10' : 'bg-rose-500/10'}`} />

      {/* Decorative Outer Border Frame */}
      <div className={`absolute inset-2.5 border ${isDark ? 'border-[#D4AF37]/50' : 'border-amber-700/20'} rounded-2xl pointer-events-none`} />
      <div className={`absolute inset-4 border-dashed ${isDark ? 'border-[#D4AF37]/30' : 'border-amber-700/15'} rounded-xl pointer-events-none`} />

      {/* Corner Ornaments */}
      <div className={`absolute top-3 left-3 w-3 h-3 border-t-2 border-l-2 ${isDark ? 'border-[#D4AF37]' : 'border-amber-700/40'} rounded-tl`} />
      <div className={`absolute top-3 right-3 w-3 h-3 border-t-2 border-r-2 ${isDark ? 'border-[#D4AF37]' : 'border-amber-700/40'} rounded-tr`} />
      <div className={`absolute bottom-3 left-3 w-3 h-3 border-b-2 border-l-2 ${isDark ? 'border-[#D4AF37]' : 'border-amber-700/40'} rounded-bl`} />
      <div className={`absolute bottom-3 right-3 w-3 h-3 border-b-2 border-r-2 ${isDark ? 'border-[#D4AF37]' : 'border-amber-700/40'} rounded-br`} />

      {/* Style Specific Decorative Top Headers */}
      {model.theme.styleType === 'botanical' && (
        <div className="z-10 flex items-center justify-center gap-2 text-emerald-800/80 text-[11px] font-serif tracking-[0.25em] uppercase pt-1">
          <span>🌿</span>
          <span className="font-semibold">ANILARIMIZA ORTAK OLUN</span>
          <span>🌿</span>
        </div>
      )}

      {model.theme.styleType === 'burgundy_rose' && (
        <div className="z-10 flex items-center justify-center gap-2 text-rose-900/80 text-[11px] font-serif tracking-[0.25em] uppercase pt-1">
          <span>🌹</span>
          <span className="font-semibold">SEVGİYLE ANILARINIZI PAYLAŞIN</span>
          <span>🌹</span>
        </div>
      )}

      {model.theme.styleType === 'navy_gold' && (
        <div className="z-10 flex items-center justify-center gap-2 text-[#D4AF37] text-[10px] font-serif tracking-[0.3em] uppercase pt-1">
          <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
          <span>CANLI FOTOĞRAF DUVARI</span>
          <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
        </div>
      )}

      {model.theme.styleType === 'boho_pampas' && (
        <div className="z-10 text-[#8B5A2B] text-[10px] font-serif tracking-[0.25em] uppercase pt-1">
          🌾 ANILARINIZ BİZE IŞIK OLSUN 🌾
        </div>
      )}

      {model.theme.styleType === 'marble' && (
        <div className="z-10 text-gray-600 text-[10px] font-serif tracking-[0.3em] uppercase pt-1">
          ✨ HOŞ GELDİNİZ ✨
        </div>
      )}

      {model.theme.styleType === 'black_gold' && (
        <div className="z-10 flex items-center justify-center gap-2 text-[#E5C158] text-[10px] font-serif tracking-[0.3em] uppercase pt-1">
          <Sparkles className="w-3.5 h-3.5 text-[#E5C158]" />
          <span>ÖZEL GÜN ANILARI</span>
          <Sparkles className="w-3.5 h-3.5 text-[#E5C158]" />
        </div>
      )}

      {/* COUPLE NAMES */}
      <div className="z-10 mt-1">
        <h3 className={`text-2xl sm:text-3xl font-serif font-bold tracking-tight uppercase ${model.theme.textClass}`}>
          {brideName || 'GİZEM'} & {groomName || 'KAAN'}
        </h3>
        <div className="flex items-center justify-center gap-2 mt-1">
          <span className={`w-8 h-[1px] ${isDark ? 'bg-[#D4AF37]/60' : 'bg-amber-800/30'}`} />
          <Heart className={`w-3.5 h-3.5 fill-current ${model.theme.accentClass}`} />
          <span className={`w-8 h-[1px] ${isDark ? 'bg-[#D4AF37]/60' : 'bg-amber-800/30'}`} />
        </div>
      </div>

      {/* INSTRUCTION NOTE */}
      <div className="z-10 px-3 my-1 max-w-[280px]">
        <p className={`text-[11px] leading-tight font-medium ${isDark ? 'text-[#F3E5AB]/90' : 'text-slate-700/90'}`}>
          {customNote}
        </p>
      </div>

      {/* QR CODE CONTAINER */}
      <div className="z-10 my-1 relative">
        <div className={`p-2.5 bg-white rounded-2xl shadow-xl border ${isDark ? 'border-[#D4AF37]/50 shadow-[#D4AF37]/10' : 'border-amber-900/10'} flex items-center justify-center relative`}>
          {qrDataUrl ? (
            <img src={qrDataUrl} alt="QR Code" className="w-28 h-28 sm:w-32 sm:h-32 object-contain rounded-xl" />
          ) : (
            <div className="w-28 h-28 bg-gray-50 rounded-xl flex items-center justify-center text-xs text-gray-400">
              <Camera className="w-6 h-6 animate-pulse" />
            </div>
          )}
          {/* Small Camera Overlay Badge */}
          <div className={`absolute -bottom-2 -right-2 p-1.5 rounded-full shadow-md border ${isDark ? 'bg-[#0B1325] text-[#D4AF37] border-[#D4AF37]' : 'bg-brand-slate text-white border-white'}`}>
            <Camera className="w-3.5 h-3.5" />
          </div>
        </div>
      </div>

      {/* FOOTER DOMAIN & INSTAGRAM */}
      <div className="z-10 mb-0.5 space-y-1 text-[11px] w-full pt-1 border-t border-dashed border-gray-400/20 max-w-[240px]">
        <div className={`flex items-center justify-center gap-1.5 font-semibold tracking-wide ${isDark ? 'text-[#D4AF37]' : 'text-slate-800'}`}>
          <Globe className="w-3 h-3 text-amber-600" />
          <span>{websiteUrl}</span>
        </div>
        <div className={`flex items-center justify-center gap-1.5 text-[10px] font-medium ${isDark ? 'text-[#F3E5AB]/80' : 'text-slate-600'}`}>
          <Instagram className="w-3 h-3 text-rose-500" />
          <span>{instagramHandle}</span>
        </div>
      </div>

    </div>
  );
}

