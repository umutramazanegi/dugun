import { useState, useEffect, MouseEvent as ReactMouseEvent } from 'react';
import { SchemaConfig } from '../schemas/types';

interface ThemeBackgroundProps {
  config: SchemaConfig;
  isActive?: boolean; // Active after envelope opens
}

export function ThemeBackground({ config, isActive = true }: ThemeBackgroundProps) {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [ripples, setRipples] = useState<Array<{ id: number; x: number; y: number }>>([]);

  // Parallax tracking
  useEffect(() => {
    if (!config.interactions.parallaxLayers) return;

    const handleMouseMove = (e: MouseEvent) => {
      const { innerWidth, innerHeight } = window;
      const x = (e.clientX / innerWidth - 0.5) * 30; // -15px to 15px
      const y = (e.clientY / innerHeight - 0.5) * 30;
      setMousePos({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [config.interactions.parallaxLayers]);

  // Click / Touch Reaction (Water Ripple for Beach Sunset / Stars for Sky)
  const handleBgClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (!config.interactions.clickReactions) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setRipples(prev => [...prev.slice(-4), { id: Date.now(), x, y }]);
  };

  const bgType = config.background.type;

  return (
    <div 
      className="fixed inset-0 pointer-events-auto z-0 overflow-hidden select-none transition-opacity duration-1000"
      onClick={handleBgClick}
    >
      {/* ================= 1. KUŞ CIVILTISI: ANIMATED SKY ================= */}
      {bgType === 'animated-sky' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#87CEEB] via-[#B0E0E6] to-[#E0F6FF]">
          {/* Cloud Layer 1 - Deep Slow Drift */}
          <div 
            className="absolute top-[8%] -left-[10%] w-[600px] h-64 bg-white/40 rounded-full blur-3xl animate-sky-cloud-1"
            style={{ transform: `translate3d(${mousePos.x * 0.4}px, ${mousePos.y * 0.4}px, 0)` }}
          />
          {/* Cloud Layer 2 - Medium Drift */}
          <div 
            className="absolute top-[35%] -right-[15%] w-[700px] h-80 bg-white/50 rounded-full blur-2xl animate-sky-cloud-2"
            style={{ transform: `translate3d(${mousePos.x * 0.8}px, ${mousePos.y * 0.8}px, 0)` }}
          />
          {/* Cloud Layer 3 - Forefront Soft Cloud */}
          <div 
            className="absolute bottom-[5%] left-[10%] w-[500px] h-56 bg-white/60 rounded-full blur-2xl animate-sky-cloud-3"
            style={{ transform: `translate3d(${mousePos.x * 1.3}px, ${mousePos.y * 1.3}px, 0)` }}
          />

          {/* Animated Flying Seagulls (Pure CSS Vector SVG Birds) */}
          {isActive && (
            <div className="absolute inset-0 pointer-events-none">
              {/* Bird 1 */}
              <div className="absolute top-[18%] left-[-10%] animate-bird-fly-1">
                <svg className="w-8 h-8 text-[#1A3A3A]/70 fill-current" viewBox="0 0 24 24">
                  <path d="M22 6c-3 0-5 2-8 5-2-2-5-3-8-3-2 0-4 1-5 2 3-1 5 0 7 2-3 0-5 2-6 4 3-1 5 0 7 2 3-3 6-6 13-6z" />
                </svg>
              </div>
              {/* Bird 2 */}
              <div className="absolute top-[28%] left-[-15%] animate-bird-fly-2" style={{ animationDelay: '3s' }}>
                <svg className="w-6 h-6 text-[#1A3A3A]/60 fill-current" viewBox="0 0 24 24">
                  <path d="M22 6c-3 0-5 2-8 5-2-2-5-3-8-3-2 0-4 1-5 2 3-1 5 0 7 2-3 0-5 2-6 4 3-1 5 0 7 2 3-3 6-6 13-6z" />
                </svg>
              </div>
              {/* Bird 3 */}
              <div className="absolute top-[12%] left-[-20%] animate-bird-fly-3" style={{ animationDelay: '6s' }}>
                <svg className="w-10 h-10 text-[#1A3A3A]/80 fill-current" viewBox="0 0 24 24">
                  <path d="M22 6c-3 0-5 2-8 5-2-2-5-3-8-3-2 0-4 1-5 2 3-1 5 0 7 2-3 0-5 2-6 4 3-1 5 0 7 2 3-3 6-6 13-6z" />
                </svg>
              </div>
            </div>
          )}

          {/* Golden Sun Rays */}
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-96 h-96 bg-gradient-radial from-[#FFD700]/30 via-[#D4AF37]/10 to-transparent rounded-full blur-2xl animate-pulse-slow" />
        </div>
      )}

      {/* ================= 2. MODERN ART DECO: LUXURY MARBLE & DRAWING GOLD LINES ================= */}
      {bgType === 'art-deco' && (
        <div className="absolute inset-0 bg-[#1A1A1A]">
          {/* Subtle Marble Texture Canvas */}
          <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#C9A961_1px,transparent_1px)] [background-size:24px_24px]" />
          
          {/* Self-Drawing Art Deco Geometric SVG Frames */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none stroke-[#C9A961]/50 fill-none" strokeWidth="1.5">
            {/* Top Left Corner Deco */}
            <path d="M 20,80 L 20,20 L 80,20 M 35,80 L 35,35 L 80,35" className="animate-deco-line-draw" />
            {/* Top Right Corner Deco */}
            <path d="M calc(100% - 20px),80 L calc(100% - 20px),20 L calc(100% - 80px),20" className="animate-deco-line-draw" />
            {/* Bottom Left Corner Deco */}
            <path d="M 20,calc(100% - 80px) L 20,calc(100% - 20px) L 80,calc(100% - 20px)" className="animate-deco-line-draw" />
            {/* Bottom Right Corner Deco */}
            <path d="M calc(100% - 20px),calc(100% - 80px) L calc(100% - 20px),calc(100% - 20px) L calc(100% - 80px),calc(100% - 20px)" className="animate-deco-line-draw" />
          </svg>

          {/* Central Golden Aura */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-radial from-[#C9A961]/20 via-transparent to-transparent rounded-full blur-3xl animate-pulse-slow" />
        </div>
      )}

      {/* ================= 3. RUSTIC GARDEN: WOOD & EUCALYPTUS ================= */}
      {bgType === 'rustic-wood' && (
        <div className="absolute inset-0 bg-[#FAF3E0] bg-[radial-gradient(#9CAF88_1px,transparent_1px)] [background-size:32px_32px] opacity-90">
          {/* Corner Eucalyptus Pampas SVG Accents */}
          <div className="absolute top-0 left-0 w-48 h-48 pointer-events-none opacity-60">
            <svg viewBox="0 0 100 100" className="w-full h-full text-[#9CAF88] fill-current animate-vine-grow">
              <path d="M10,10 Q30,50 10,90 Q50,30 90,10 Q30,10 10,10 Z" />
            </svg>
          </div>
          <div className="absolute bottom-0 right-0 w-56 h-56 pointer-events-none opacity-60 rotate-180">
            <svg viewBox="0 0 100 100" className="w-full h-full text-[#E2725B] fill-current animate-vine-grow">
              <path d="M10,10 Q30,50 10,90 Q50,30 90,10 Q30,10 10,10 Z" />
            </svg>
          </div>

          {/* Floating Pampas Dust */}
          <div className="absolute inset-0 pointer-events-none">
            <div className="absolute top-1/4 left-1/3 w-3 h-3 rounded-full bg-[#9CAF88]/30 animate-pampas-float" />
            <div className="absolute top-2/3 right-1/4 w-2 h-2 rounded-full bg-[#E2725B]/30 animate-pampas-float" style={{ animationDelay: '2s' }} />
          </div>
        </div>
      )}

      {/* ================= 4. BEACH SUNSET: TURQUOISE TO CORAL SHIFT ================= */}
      {bgType === 'sunset-gradient' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#40E0D0] via-[#FF7F50] to-[#001F3F] animate-sunset-shift">
          {/* Water Shimmer Overlay */}
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.25),transparent_70%)]" />
          
          {/* Animated Waves at Bottom */}
          <div className="absolute bottom-0 left-0 right-0 h-32 opacity-40 pointer-events-none">
            <svg className="w-full h-full text-[#001F3F] fill-current animate-wave-motion" viewBox="0 0 1200 120" preserveAspectRatio="none">
              <path d="M0,0 C150,90 350,-40 500,50 C650,140 900,10 1200,40 L1200,120 L0,120 Z"></path>
            </svg>
          </div>
        </div>
      )}

      {/* ================= 5. BOĞAZ ESİNTİSİ: MIDNIGHT NAVY & WATER RIPPLES ================= */}
      {bgType === 'navy-sea' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A] via-[#1E293B] to-[#0284C7]">
          <div className="absolute inset-0 bg-[radial-gradient(#38BDF8_1px,transparent_1px)] [background-size:28px_28px] opacity-20" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-sky-500/10 rounded-full blur-3xl animate-pulse-slow" />
          {/* Animated Water Ripples at Bottom */}
          <div className="absolute bottom-0 inset-x-0 h-40 opacity-30 pointer-events-none">
            <svg className="w-full h-full text-[#38BDF8] fill-current animate-wave-motion" viewBox="0 0 1200 120" preserveAspectRatio="none">
              <path d="M0,20 C200,60 400,-20 600,40 C800,100 1000,0 1200,30 L1200,120 L0,120 Z"></path>
            </svg>
          </div>
        </div>
      )}

      {/* ================= 6. GELİN'İN RÜYASI / GÜL ÇEŞMESİ: ROSE PETALS ================= */}
      {bgType === 'rose-romance' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#FFF5F6] via-[#FFE4E6] to-[#D8A49B]">
          <div className="absolute inset-0 bg-[radial-gradient(#D8A49B_1px,transparent_1px)] [background-size:28px_28px] opacity-25" />
          {/* Falling Petals Effect */}
          <div className="absolute top-10 left-[15%] w-4 h-4 rounded-tl-full rounded-br-full bg-[#BE123C]/30 animate-pampas-float" />
          <div className="absolute top-20 right-[20%] w-3 h-3 rounded-tl-full rounded-br-full bg-[#D8A49B]/40 animate-pampas-float" style={{ animationDelay: '3s' }} />
        </div>
      )}

      {/* ================= 7. ÇİÇEK YAĞMURU: BOTANICAL GARDEN ================= */}
      {bgType === 'botanical-garden' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#FCE7F3] via-[#F472B6] to-[#DB2777]">
          <div className="absolute inset-0 bg-[radial-gradient(#FFFFFF_1px,transparent_1px)] [background-size:24px_24px] opacity-30" />
          <div className="absolute bottom-10 left-10 w-40 h-40 bg-white/20 rounded-full blur-2xl animate-pulse-slow" />
        </div>
      )}

      {/* ================= 8. ZEYTİN MİRASI: OLIVE LEGACY ================= */}
      {bgType === 'olive-legacy' && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#F7F9F5] via-[#ECF3E8] to-[#3F6212]/20">
          <div className="absolute top-0 left-0 w-48 h-48 opacity-40 pointer-events-none text-[#3F6212]">
            <svg viewBox="0 0 100 100" className="w-full h-full fill-current animate-vine-grow">
              <path d="M20,10 Q40,40 20,80 Q50,30 80,20 Z" />
            </svg>
          </div>
        </div>
      )}

      {/* ================= 9. KLASİK DAVETİYE: CLASSIC GOLD ================= */}
      {bgType === 'classic-gold' && (
        <div className="absolute inset-0 bg-[#FAF8F5]">
          <div className="absolute inset-0 bg-[radial-gradient(#C5A059_1px,transparent_1px)] [background-size:30px_30px] opacity-20" />
          {/* Gold Frame Border Accent */}
          <div className="absolute inset-6 border border-[#C5A059]/30 rounded-2xl pointer-events-none" />
        </div>
      )}

      {/* CLICK RIPPLES */}
      {ripples.map(r => (
        <div
          key={r.id}
          className="absolute rounded-full border-2 border-white/60 pointer-events-none animate-water-ripple"
          style={{
            left: r.x - 20,
            top: r.y - 20,
            width: 40,
            height: 40,
          }}
        />
      ))}

      {/* CSS KEYFRAME INJECTIONS */}
      <style>{`
        /* Sky Cloud Animations */
        @keyframes skyCloud1 {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(60px); }
        }
        @keyframes skyCloud2 {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(-80px); }
        }
        @keyframes skyCloud3 {
          0%, 100% { transform: translateX(0px); }
          50% { transform: translateX(40px); }
        }
        .animate-sky-cloud-1 { animation: skyCloud1 25s ease-in-out infinite; }
        .animate-sky-cloud-2 { animation: skyCloud2 32s ease-in-out infinite; }
        .animate-sky-cloud-3 { animation: skyCloud3 20s ease-in-out infinite; }

        /* Bird Flying sine curves */
        @keyframes birdFly1 {
          0% { transform: translate(0vw, 0vh) scale(0.8); }
          50% { transform: translate(60vw, -10vh) scale(1.1); }
          100% { transform: translate(120vw, 5vh) scale(0.9); }
        }
        @keyframes birdFly2 {
          0% { transform: translate(0vw, 0vh) scale(0.6); }
          50% { transform: translate(65vw, -15vh) scale(0.9); }
          100% { transform: translate(125vw, 2vh) scale(0.7); }
        }
        @keyframes birdFly3 {
          0% { transform: translate(0vw, 0vh) scale(1); }
          50% { transform: translate(55vw, -8vh) scale(1.2); }
          100% { transform: translate(115vw, 8vh) scale(0.8); }
        }
        .animate-bird-fly-1 { animation: birdFly1 18s linear infinite; }
        .animate-bird-fly-2 { animation: birdFly2 22s linear infinite; }
        .animate-bird-fly-3 { animation: birdFly3 16s linear infinite; }

        /* Deco Stroke Drawing */
        @keyframes decoDraw {
          0% { stroke-dasharray: 0 500; }
          100% { stroke-dasharray: 500 0; }
        }
        .animate-deco-line-draw { animation: decoDraw 3s ease-out forwards; }

        /* Pampas Dust Floating */
        @keyframes pampasFloat {
          0%, 100% { transform: translateY(0) scale(1); opacity: 0.3; }
          50% { transform: translateY(-30px) scale(1.3); opacity: 0.8; }
        }
        .animate-pampas-float { animation: pampasFloat 6s ease-in-out infinite; }

        /* Sunset Shift */
        @keyframes sunsetShift {
          0%, 100% { filter: hue-rotate(0deg); }
          50% { filter: hue-rotate(25deg); }
        }
        .animate-sunset-shift { animation: sunsetShift 20s ease-in-out infinite; }

        /* Wave Motion */
        @keyframes waveMotion {
          0%, 100% { transform: translateX(0); }
          50% { transform: translateX(-30px); }
        }
        .animate-wave-motion { animation: waveMotion 10s ease-in-out infinite; }

        /* Water Ripple */
        @keyframes waterRipple {
          0% { transform: scale(0.2); opacity: 1; }
          100% { transform: scale(3.5); opacity: 0; }
        }
        .animate-water-ripple { animation: waterRipple 0.8s ease-out forwards; }

        /* Pulse slow */
        @keyframes pulseSlow {
          0%, 100% { opacity: 0.4; transform: scale(1); }
          50% { opacity: 0.8; transform: scale(1.08); }
        }
        .animate-pulse-slow { animation: pulseSlow 8s ease-in-out infinite; }
      `}</style>
    </div>
  );
}
