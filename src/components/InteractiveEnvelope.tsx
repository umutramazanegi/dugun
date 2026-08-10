import { useState, useRef, useEffect, useCallback } from 'react';
import { SchemaConfig } from '../schemas/types';
import { themeSoundEngine } from '../utils/soundEffects';
import { Mail, Sparkles, Volume2, VolumeX, Heart } from 'lucide-react';
import { extractDriveId, formatMediaUrl } from '../lib/utils';

interface InteractiveEnvelopeProps {
  config: SchemaConfig;
  coupleDisplay: string;
  weddingDate: string;
  onOpenComplete: () => void;
  onStartAudio?: () => void;
  openingVideoUrl?: string;
}

export function InteractiveEnvelope({
  config,
  coupleDisplay,
  weddingDate,
  onOpenComplete,
  onStartAudio,
  openingVideoUrl
}: InteractiveEnvelopeProps) {
  // Envelope States: 'closed' | 'video_playing' | 'opening' | 'opened'
  const [envelopeState, setEnvelopeState] = useState<'closed' | 'video_playing' | 'opening' | 'opened'>('closed');
  const [soundMuted, setSoundMuted] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fallbackTimerRef = useRef<NodeJS.Timeout | null>(null);
  const hasFinishedRef = useRef(false);

  const videoUrl = openingVideoUrl || config.openingVideoUrl || config.interactions.openingVideoUrl;

  const handleVideoFinish = useCallback(() => {
    if (hasFinishedRef.current) return;
    hasFinishedRef.current = true;
    if (fallbackTimerRef.current) {
      clearTimeout(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
    
    // Immediately start background audio song as video exits
    if (onStartAudio) {
      onStartAudio();
    }

    // Smooth 500ms fade transition into the invitation
    setIsFadingOut(true);
    setTimeout(() => {
      setEnvelopeState('opened');
      onOpenComplete();
    }, 500);
  }, [onOpenComplete, onStartAudio]);

  useEffect(() => {
    return () => {
      if (fallbackTimerRef.current) {
        clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  // When switching to video_playing, ensure video and background music start playing immediately
  useEffect(() => {
    if (envelopeState === 'video_playing') {
      if (onStartAudio) {
        onStartAudio();
      }
      if (videoRef.current) {
        const video = videoRef.current;
        video.currentTime = 0;
        const promise = video.play();
        if (promise !== undefined) {
          promise.catch((err) => {
            console.warn('Video auto-play error, retrying:', err);
          });
        }
      }
    }
  }, [envelopeState, onStartAudio]);

  const handleOpenEnvelope = () => {
    if (envelopeState !== 'closed') return;

    // Immediately start background music when opening envelope / video starts
    if (onStartAudio) {
      onStartAudio();
    }

    if (videoUrl) {
      hasFinishedRef.current = false;
      setIsFadingOut(false);
      setEnvelopeState('video_playing');
      return;
    }

    // Play background song immediately on envelope opening
    if (onStartAudio) {
      onStartAudio();
    }

    // Play theme sound effect if enabled & not muted
    if (config.interactions.soundEnabled && !soundMuted) {
      themeSoundEngine.playSound(config.interactions.soundType);
    }

    // Step 1: Flap opens with 3D rotation
    setEnvelopeState('opening');

    // Step 2: After 800ms 3D flap flip, envelope scales down and fades out
    setTimeout(() => {
      setEnvelopeState('opened');
      onOpenComplete();
    }, 900);
  };

  if (envelopeState === 'opened') return null;

  const { colors, typography } = config;
  const formattedVideoSrc = videoUrl ? formatMediaUrl(videoUrl) : '';
  const driveId = videoUrl ? extractDriveId(videoUrl) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md select-none">
      
      {/* VIDEO PLAYING FULLSCREEN OVERLAY */}
      {envelopeState === 'video_playing' && videoUrl && (
        <div 
          className={`fixed inset-0 z-[100] bg-black w-screen h-screen overflow-hidden flex items-center justify-center cursor-pointer transition-opacity duration-500 ${
            isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          onClick={handleVideoFinish}
          title="Davetiyeye geçmek için dokunun"
        >
          {/* Video Player or Fallback Embed */}
          {!videoError ? (
            <video
              ref={videoRef}
              src={formattedVideoSrc}
              autoPlay
              playsInline
              controls={false}
              disablePictureInPicture
              controlsList="nodownload nofullscreen noremoteplayback"
              className="w-full h-full object-cover select-none pointer-events-none"
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                if (v.duration && isFinite(v.duration) && v.duration > 0) {
                  if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
                  fallbackTimerRef.current = setTimeout(() => {
                    handleVideoFinish();
                  }, Math.max(1000, Math.round(v.duration * 1000) + 150));
                }
              }}
              onTimeUpdate={(e) => {
                const v = e.currentTarget;
                if (v.duration && isFinite(v.duration) && v.currentTime >= v.duration - 0.3) {
                  handleVideoFinish();
                }
              }}
              onEnded={handleVideoFinish}
              onPause={(e) => {
                const v = e.currentTarget;
                if (v.duration && isFinite(v.duration) && v.currentTime >= v.duration - 0.4) {
                  handleVideoFinish();
                }
              }}
              onError={() => {
                console.warn('HTML5 Video load failed, switching to Drive embed fallback');
                setVideoError(true);
                if (fallbackTimerRef.current) clearTimeout(fallbackTimerRef.current);
                fallbackTimerRef.current = setTimeout(() => {
                  handleVideoFinish();
                }, 9000);
              }}
            />
          ) : (
            // Google Drive Embed Fallback if HTML5 direct video tag fails
            <div className="w-full h-full flex flex-col items-center justify-center bg-black relative">
              {driveId ? (
                <iframe
                  src={`https://drive.google.com/file/d/${driveId}/preview`}
                  className="w-full h-full border-0 pointer-events-auto object-cover"
                  allow="autoplay"
                  title="Açılış Videosu"
                />
              ) : (
                <div className="text-white text-center p-6">
                  <button
                    onClick={handleVideoFinish}
                    className="px-6 py-3 rounded-full bg-amber-500 text-white font-bold text-sm cursor-pointer"
                  >
                    Davetiyeyi Aç
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* REGULAR ENVELOPE (WHEN NOT IN VIDEO_PLAYING) */}
      {envelopeState !== 'video_playing' && (
        <>
          {/* Sound Toggle Button */}
          <button
            onClick={() => setSoundMuted(!soundMuted)}
            className="absolute top-6 right-6 z-50 p-3 rounded-full bg-white/20 backdrop-blur-md text-white hover:bg-white/40 transition-all border border-white/30 cursor-pointer"
            title={soundMuted ? "Sesi Aç" : "Sesi Kapat"}
          >
            {soundMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>

          {/* ENVELOPE WRAPPER WITH PERSPECTIVE */}
          <div 
            className={`relative w-full max-w-md aspect-[4/3] sm:aspect-[16/10] cursor-pointer group transition-all duration-700 ${
              envelopeState === 'opening' ? 'scale-95 opacity-0' : 'animate-pulse-subtle hover:scale-[1.02]'
            }`}
            style={{ perspective: '1200px' }}
            onClick={handleOpenEnvelope}
          >
            {/* ENVELOPE BODY BASE */}
            <div 
              className="absolute inset-0 rounded-2xl shadow-2xl border-2 overflow-hidden flex flex-col justify-between p-6 sm:p-8"
              style={{ 
                backgroundColor: colors.surface, 
                borderColor: colors.primary,
                boxShadow: `0 20px 50px ${colors.overlay}` 
              }}
            >
              {/* Subtle Background Pattern */}
              <div 
                className="absolute inset-0 opacity-10 pointer-events-none"
                style={{ 
                  backgroundImage: `radial-gradient(${colors.primary} 1px, transparent 1px)`,
                  backgroundSize: '20px 20px'
                }}
              />

              {/* Top Header Tagline */}
              <div className="text-center z-10 pt-1">
                <span 
                  className="text-[10px] sm:text-xs uppercase tracking-[0.3em] font-bold block mb-1"
                  style={{ color: colors.primary }}
                >
                  DÜĞÜN DAVETİYESİ
                </span>
                <div className="w-12 h-[1px] mx-auto opacity-40" style={{ backgroundColor: colors.primary }} />
              </div>

              {/* Couple Name - UPPER SECTION (clearly above the center wax seal) */}
              <div className="text-center z-10 mt-1 mb-auto">
                <h2 
                  className="text-2xl sm:text-3xl md:text-4xl font-serif tracking-tight px-4 leading-tight"
                  style={{ 
                    color: colors.text,
                    fontFamily: typography.scriptFont || typography.headingFont 
                  }}
                >
                  {coupleDisplay}
                </h2>
              </div>

              {/* Wedding Date - LOWER SECTION (below the center wax seal) */}
              <div className="text-center z-10 mt-auto mb-2">
                <p 
                  className="text-[11px] sm:text-xs font-semibold tracking-widest uppercase"
                  style={{ color: colors.textMuted }}
                >
                  {weddingDate}
                </p>
              </div>

              {/* Bottom Call-To-Action Seal */}
              <div className="text-center z-10 pb-1">
                <div 
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider text-white shadow-lg transition-transform group-hover:scale-105"
                  style={{ backgroundColor: colors.buttonBg, color: colors.buttonText }}
                >
                  <Sparkles className="w-3.5 h-3.5 animate-spin-slow" />
                  <span>ZARFI AÇMAK İÇİN DOKUNUN</span>
                </div>
              </div>
            </div>

            {/* 3D TOP FLAP ROTATION ELEMENT */}
            <div 
              className={`absolute top-0 left-0 right-0 h-1/2 origin-top rounded-t-2xl transition-transform duration-800 ease-in-out pointer-events-none`}
              style={{
                transformStyle: 'preserve-3d',
                transform: envelopeState === 'opening' ? 'rotateX(-180deg)' : 'rotateX(0deg)',
                backgroundColor: colors.primary,
                borderBottom: `2px solid ${colors.accent}`,
                boxShadow: '0 4px 15px rgba(0,0,0,0.15)',
              }}
            >
              {/* Backface / Inside Flap Decor */}
              <div 
                className="absolute inset-0 flex items-center justify-center rounded-t-2xl"
                style={{ 
                  backfaceVisibility: 'hidden',
                  backgroundColor: colors.primary
                }}
              >
                <div className="w-12 h-12 rounded-full border-2 border-white/40 flex items-center justify-center text-white shadow-inner">
                  <Heart className="w-6 h-6 fill-white/20 text-white" />
                </div>
              </div>
            </div>

            {/* WAX SEAL BUTTON IN CENTER */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none">
              <div 
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-full flex items-center justify-center text-white shadow-2xl border-2 border-white/60 animate-bounce-subtle"
                style={{ backgroundColor: colors.primary }}
              >
                <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full border border-dashed border-white/50 flex items-center justify-center text-center">
                  <Mail className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
              </div>
            </div>

          </div>
        </>
      )}

      {/* Keyframe helpers for subtle envelope animation */}
      <style>{`
        @keyframes pulseSubtle {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.015); }
        }
        .animate-pulse-subtle {
          animation: pulseSubtle 3s ease-in-out infinite;
        }
        @keyframes bounceSubtle {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-6px); }
        }
        .animate-bounce-subtle {
          animation: bounceSubtle 2.5s ease-in-out infinite;
        }
        @keyframes spinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        .animate-spin-slow {
          animation: spinSlow 12s linear infinite;
        }
      `}</style>

    </div>
  );
}
