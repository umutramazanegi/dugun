import { useState, useEffect, useRef, useCallback, type FormEvent } from "react";
import { useParams, Link, useSearchParams } from "react-router-dom";
import { 
  MapPin, Clock, Calendar, Heart, Camera, Send, VolumeX, Volume2, 
  ArrowLeft, Navigation, Sparkles, ChevronLeft, ChevronRight, X, CheckCircle2, 
  Copy, Check, Gift, Landmark, Mail, RefreshCw
} from "lucide-react";
import { format } from "date-fns";
import { tr } from "date-fns/locale";
import { defaultWeddingConfigs, type WeddingConfig } from "../data/weddingConfigs";
import { formatAudioUrl, formatMediaUrl } from "../lib/utils";
import { getSchemaConfig, schemaRegistry } from "../schemas/registry";
import { ThemeInjector } from "../schemas/ThemeInjector";
import { ThemeBackground } from "../components/ThemeBackground";
import { InteractiveEnvelope } from "../components/InteractiveEnvelope";

export function Invitation() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isPreviewMode = searchParams.get("mode") === "preview";
  
  const activeSlug = slug || "umut-ayse";

  // Configuration state
  const [config, setConfig] = useState<WeddingConfig>(
    defaultWeddingConfigs[activeSlug] || defaultWeddingConfigs['umut-ayse']
  );

  // Envelope Opened State
  const [envelopeOpened, setEnvelopeOpened] = useState(false);

  // Real-time Countdown State
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  
  // Audio state
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Gallery Lightbox state
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(null);

  // IBAN Copy Feedback State
  const [ibanCopied, setIbanCopied] = useState(false);

  // RSVP Form State
  const [rsvpData, setRsvpData] = useState({
    name: "",
    status: "katilacagim",
    count: "1",
    notes: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Schema Config Resolution
  const targetSchema = schemaRegistry[activeSlug] ? activeSlug : (config.templateId || activeSlug);
  const schemaConfig = getSchemaConfig(targetSchema);

  // Load backend or fallback data
  useEffect(() => {
    fetch(`/api/invitations/${activeSlug}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error && data.brideName) {
          const baseConfig = defaultWeddingConfigs[activeSlug] || defaultWeddingConfigs['umut-ayse'];
          
          let dateStr = baseConfig.dateFormatted;
          let timeStr = baseConfig.timeFormatted;
          if (data.weddingDate) {
            try {
              const d = new Date(data.weddingDate);
              dateStr = format(d, 'd MMMM yyyy', { locale: tr });
              timeStr = format(d, 'HH:mm');
            } catch {}
          }

          let customGallery = baseConfig.gallery;
          if (data.galleryUrls && typeof data.galleryUrls === 'string' && data.galleryUrls.trim().length > 0) {
            const lines = data.galleryUrls.split(/[\n,]+/).map((s: string) => s.trim()).filter(Boolean);
            if (lines.length > 0) {
              customGallery = lines.map((url: string, idx: number) => ({
                id: `custom-g-${idx}`,
                url: formatMediaUrl(url),
                caption: `${data.brideName || baseConfig.brideName} & ${data.groomName || baseConfig.groomName}`,
                aspectRatio: idx % 3 === 0 ? 'tall' : 'square'
              }));
            }
          }

          const activeLocation = (data.location && data.location.trim().length > 0) 
            ? data.location.trim() 
            : (baseConfig.venueAddress || baseConfig.venueName);

          setConfig({
            ...baseConfig,
            slug: data.slug || activeSlug,
            brideName: data.brideName || baseConfig.brideName,
            groomName: data.groomName || baseConfig.groomName,
            brideParents: data.brideParents || baseConfig.brideParents || "Fatma & Ali Yılmaz",
            groomParents: data.groomParents || baseConfig.groomParents || "Aysel & Hasan Demir",
            coupleDisplay: `${data.brideName || baseConfig.brideName} & ${data.groomName || baseConfig.groomName}`,
            venueName: data.location || baseConfig.venueName,
            venueAddress: activeLocation,
            mapNavUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(activeLocation)}`,
            weddingDateIso: data.weddingDate || baseConfig.weddingDateIso,
            dateFormatted: dateStr,
            timeFormatted: timeStr,
            kinaDate: data.kinaDate || baseConfig.kinaDate || "14 Eylül 2026 - 19:00",
            kinaLocation: data.kinaLocation || baseConfig.kinaLocation || "Lale Sultan Kına Salonu, Beşiktaş",
            ibanNumber: data.ibanNumber !== undefined && data.ibanNumber !== null ? data.ibanNumber : (baseConfig.ibanNumber || ""),
            ibanHolder: data.ibanHolder !== undefined && data.ibanHolder !== null ? data.ibanHolder : (baseConfig.ibanHolder || ""),
            audioUrl: data.audioUrl !== undefined ? data.audioUrl : baseConfig.audioUrl,
            openingVideoUrl: data.openingVideoUrl !== undefined ? data.openingVideoUrl : baseConfig.openingVideoUrl,
            heroPhotoUrl: data.heroPhotoUrl ? formatMediaUrl(data.heroPhotoUrl) : baseConfig.heroPhotoUrl,
            gallery: customGallery,
            templateId: data.templateId || baseConfig.templateId || activeSlug
          });
        }
      })
      .catch(() => {
        if (defaultWeddingConfigs[activeSlug]) {
          setConfig(defaultWeddingConfigs[activeSlug]);
        }
      });
  }, [activeSlug]);

  // Start background song
  const startAudio = useCallback(() => {
    if (audioRef.current) {
      const promise = audioRef.current.play();
      if (promise !== undefined) {
        promise
          .then(() => {
            setIsPlaying(true);
          })
          .catch(e => {
            console.log("Audio play error:", e);
          });
      }
    }
  }, []);

  // Audio setup
  useEffect(() => {
    if (config.audioUrl) {
      const playableSrc = formatAudioUrl(config.audioUrl);
      const audio = new Audio(playableSrc);
      audio.loop = true;
      audioRef.current = audio;

      if (envelopeOpened) {
        startAudio();
      }
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [config.audioUrl, envelopeOpened, startAudio]);

  // Countdown timer loop
  useEffect(() => {
    const target = new Date(config.weddingDateIso).getTime();
    
    const updateCountdown = () => {
      const now = new Date().getTime();
      const diff = Math.max(0, Math.floor((target - now) / 1000));
      setSecondsLeft(diff);
    };

    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [config.weddingDateIso]);

  const days = Math.floor(secondsLeft / (3600 * 24));
  const hours = Math.floor((secondsLeft % (3600 * 24)) / 3600);
  const minutes = Math.floor((secondsLeft % 3600) / 60);
  const seconds = secondsLeft % 60;

  // Toggle Audio
  const toggleAudio = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play().catch(e => console.log("Audio play error:", e));
      }
      setIsPlaying(!isPlaying);
    }
  };

  // RSVP Form Submit
  const handleRsvpSubmit = (e: FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const guestCountNum = rsvpData.status === "katilamayacagim" ? 0 : parseInt(rsvpData.count);

    fetch("/api/rsvp", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: rsvpData.name,
        count: guestCountNum,
        notes: `[Durum: ${rsvpData.status === 'katilacagim' ? 'Katılacak' : 'Katılamayacak'}] ${rsvpData.notes}`,
        weddingSlug: activeSlug
      })
    })
      .then(res => res.json())
      .then(data => {
        setIsSubmitting(false);
        if (data.success) {
          setIsSubmitted(true);
        }
      })
      .catch(() => {
        setIsSubmitting(false);
        setIsSubmitted(true);
      });
  };

  const openLightbox = (index: number) => setSelectedImageIndex(index);
  const closeLightbox = () => setSelectedImageIndex(null);
  const nextImage = () => {
    if (selectedImageIndex !== null) {
      setSelectedImageIndex((selectedImageIndex + 1) % config.gallery.length);
    }
  };
  const prevImage = () => {
    if (selectedImageIndex !== null) {
      setSelectedImageIndex((selectedImageIndex - 1 + config.gallery.length) % config.gallery.length);
    }
  };

  const { colors, typography } = schemaConfig;

  return (
    <ThemeInjector config={schemaConfig} className="min-h-screen font-sans relative overflow-x-hidden">
      
      {/* ISOLATED DYNAMIC THEME BACKGROUND */}
      <ThemeBackground config={schemaConfig} isActive={envelopeOpened} />

      {/* 3D INTERACTIVE ENVELOPE OVERLAY */}
      {!envelopeOpened && (
        <InteractiveEnvelope
          config={schemaConfig}
          coupleDisplay={config.coupleDisplay}
          weddingDate={config.dateFormatted}
          openingVideoUrl={config.openingVideoUrl || schemaConfig.interactions.openingVideoUrl}
          onOpenComplete={() => {
            setEnvelopeOpened(true);
            window.scrollTo(0, 0);
            startAudio();
          }}
          onStartAudio={startAudio}
        />
      )}

      {/* TOP HEADER STICKY BAR (Only shown in preview mode) */}
      {isPreviewMode && (
        <div className="sticky top-0 z-40 bg-black/80 backdrop-blur-md text-white px-4 py-3 flex items-center justify-between shadow-lg text-xs sm:text-sm border-b border-white/10">
          <Link to="/sablonlar" className="flex items-center gap-1.5 text-white/80 hover:text-white transition-colors font-medium">
            <ArrowLeft className="w-4 h-4" /> Tüm Ürünler
          </Link>

          <div className="flex items-center gap-2">
            <span className="font-serif tracking-wider font-semibold text-amber-300 hidden sm:inline">
              Şablon: {schemaConfig.name}
            </span>
            <span className="bg-amber-500/20 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider">
              Ön İzleme Modu
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button 
              type="button" 
              onClick={() => setEnvelopeOpened(false)}
              className="text-white/80 hover:text-white text-xs flex items-center gap-1 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-full transition-all"
              title="Zarfı Yeniden Göster"
            >
              <RefreshCw className="w-3.5 h-3.5" /> <span className="hidden md:inline">Zarfı Aç</span>
            </button>
            
            <Link 
              to={`/siparis?sablon=${schemaConfig.id}`} 
              className="bg-amber-500 hover:bg-amber-400 text-black px-4 py-1.5 rounded-full font-bold text-xs uppercase tracking-wider transition-all transform hover:scale-105 shadow-md flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Şablonu Seç
            </Link>
          </div>
        </div>
      )}

      {/* FLOATING AUDIO CONTROLLER */}
      {config.audioUrl && (
        <button 
          onClick={toggleAudio}
          title={isPlaying ? "Müziği Durdur" : "Arka Plan Müziğini Başlat"}
          className="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all transform hover:scale-110 active:scale-95 group border-2"
          style={{ 
            backgroundColor: colors.surface, 
            color: colors.primary,
            borderColor: colors.primary 
          }}
        >
          <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
            <span 
              className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isPlaying ? 'block' : 'hidden'}`}
              style={{ backgroundColor: colors.primary }}
            />
            <span className="relative inline-flex rounded-full h-3.5 w-3.5" style={{ backgroundColor: colors.primary }} />
          </span>
          {isPlaying ? (
            <VolumeX className="w-6 h-6 animate-pulse" />
          ) : (
            <Volume2 className="w-6 h-6 group-hover:animate-bounce" />
          )}
        </button>
      )}

      {/* MAIN INVITATION CARD FRAME (ISOLATED THEME STYLING) */}
      <main 
        className={`relative z-10 max-w-lg sm:max-w-2xl md:max-w-3xl lg:max-w-4xl mx-auto min-h-screen my-4 sm:my-8 rounded-3xl shadow-2xl border pb-20 transition-all duration-1000 ${
          envelopeOpened ? 'opacity-100 translate-y-0 scale-100' : 'opacity-0 translate-y-12 scale-95 pointer-events-none'
        }`}
        style={{
          backgroundColor: colors.cardBg,
          borderColor: colors.cardBorder,
          boxShadow: `0 25px 60px ${colors.overlay}`
        }}
      >
        
        {/* ================= HERO SECTION ================= */}
        <section className="relative min-h-[80vh] flex flex-col justify-between items-center text-center px-6 sm:px-12 pt-12 pb-16 overflow-hidden animate-stagger-1">
          
          {/* Header Tagline */}
          <div className="w-full flex flex-col items-center">
            <span 
              className="tracking-[0.35em] text-[11px] sm:text-xs font-semibold uppercase mb-2 flex items-center gap-2"
              style={{ color: colors.primary }}
            >
              <span className="w-6 h-[1px]" style={{ backgroundColor: colors.primary }} />
              {config.heroTagline}
              <span className="w-6 h-[1px]" style={{ backgroundColor: colors.primary }} />
            </span>
            <div className="w-12 h-[1px] my-1 opacity-30" style={{ backgroundColor: colors.primary }} />
          </div>

          {/* Couple Names */}
          <div className="my-6">
            <h1 
              className="text-5xl sm:text-6xl md:text-7xl tracking-tight leading-tight mb-2"
              style={{ 
                color: colors.text,
                fontFamily: typography.scriptFont || typography.headingFont 
              }}
            >
              {config.brideName}
            </h1>
            <div className="my-2 flex items-center justify-center gap-4">
              <span className="w-12 h-[1px] opacity-30" style={{ backgroundColor: colors.primary }} />
              <span className="font-serif italic text-3xl sm:text-4xl font-light" style={{ color: colors.primary }}>&amp;</span>
              <span className="w-12 h-[1px] opacity-30" style={{ backgroundColor: colors.primary }} />
            </div>
            <h1 
              className="text-5xl sm:text-6xl md:text-7xl tracking-tight leading-tight"
              style={{ 
                color: colors.text,
                fontFamily: typography.scriptFont || typography.headingFont 
              }}
            >
              {config.groomName}
            </h1>
          </div>

          {/* Hero Couple Photo Frame */}
          <div 
            className="relative my-6 w-64 h-80 sm:w-80 sm:h-[420px] md:w-96 md:h-[480px] rounded-t-full rounded-b-3xl overflow-hidden border-4 shadow-2xl p-1 transform hover:scale-[1.02] transition-transform duration-500"
            style={{ 
              borderColor: colors.surface,
              background: `linear-gradient(to bottom, ${colors.primary}, ${colors.secondary}, ${colors.surface})` 
            }}
          >
            <img 
              src={config.heroPhotoUrl} 
              alt={config.coupleDisplay} 
              className="w-full h-full object-cover rounded-t-full rounded-b-2xl"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
            <div className="absolute bottom-4 left-0 right-0 text-white font-serif italic text-sm sm:text-base tracking-widest text-center">
              Aşkla, Sonsuzluğa...
            </div>
          </div>

          {/* Date & Location Highlights */}
          <div className="w-full space-y-4 pt-4 max-w-xl mx-auto">
            <p className="text-sm sm:text-base md:text-lg font-light px-4 leading-relaxed" style={{ color: colors.textMuted }}>
              "Bu özel günümüzde sizleri de aramızda görmekten mutluluk duyarız."
            </p>
            
            <div 
              className="inline-flex items-center gap-3 sm:gap-4 border rounded-full px-6 sm:px-8 py-3 shadow-sm text-xs sm:text-sm md:text-base font-serif"
              style={{ 
                backgroundColor: colors.surface, 
                borderColor: colors.cardBorder,
                color: colors.text 
              }}
            >
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: colors.primary }} />
              <span>{config.dateFormatted}</span>
              <span style={{ color: colors.primary }}>•</span>
              <Clock className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: colors.primary }} />
              <span>{config.timeFormatted}</span>
            </div>
          </div>

        </section>

        {/* ================= INVITATION QUOTE SECTION ================= */}
        <section 
          className="px-8 sm:px-12 py-12 text-center border-y relative animate-stagger-2"
          style={{ 
            borderColor: colors.cardBorder,
            backgroundColor: `${colors.primary}0D`
          }}
        >
          <div className="max-w-2xl mx-auto">
            <Sparkles className="w-7 h-7 mx-auto mb-4 opacity-75" style={{ color: colors.primary }} />
            <p 
              className="italic text-lg sm:text-xl md:text-2xl leading-relaxed font-serif"
              style={{ color: colors.text }}
            >
              "{config.invitationText}"
            </p>
            <div className="w-24 h-[2px] mx-auto mt-6 opacity-40" style={{ backgroundColor: colors.primary }} />
          </div>

          {/* PARENTS SECTION */}
          {(config.brideParents || config.groomParents) && (
            <div className="mt-10 pt-8 border-t grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto" style={{ borderColor: colors.cardBorder }}>
              <div className="p-5 rounded-2xl border shadow-xs text-center" style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
                <span className="text-[11px] font-bold uppercase tracking-widest block mb-1" style={{ color: colors.primary }}>Gelin Ailesi</span>
                <p className="font-serif text-base font-medium" style={{ color: colors.text }}>{config.brideParents || "Yılmaz Ailesi"}</p>
              </div>
              <div className="p-5 rounded-2xl border shadow-xs text-center" style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
                <span className="text-[11px] font-bold uppercase tracking-widest block mb-1" style={{ color: colors.primary }}>Damat Ailesi</span>
                <p className="font-serif text-base font-medium" style={{ color: colors.text }}>{config.groomParents || "Demir Ailesi"}</p>
              </div>
            </div>
          )}
        </section>

        {/* ================= REAL-TIME COUNTDOWN ================= */}
        <section className="px-6 py-12 text-center relative animate-stagger-3">
          <span className="tracking-[0.25em] text-xs font-bold uppercase mb-2 block" style={{ color: colors.primary }}>
            Büyük Günü Bekliyoruz
          </span>
          <h2 className="text-2xl sm:text-3xl mb-8 font-serif" style={{ color: colors.text }}>
            Düğün Gününe Kalan Zaman
          </h2>

          <div className="grid grid-cols-4 gap-2 sm:gap-4 max-w-xl mx-auto">
            {/* Days */}
            <div className="p-3 sm:p-5 rounded-2xl border shadow-xs flex flex-col items-center" style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
              <span className="text-2xl sm:text-4xl font-bold font-serif" style={{ color: colors.text }}>
                {String(days).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs uppercase tracking-wider mt-1" style={{ color: colors.textMuted }}>
                Gün
              </span>
            </div>

            {/* Hours */}
            <div className="p-3 sm:p-5 rounded-2xl border shadow-xs flex flex-col items-center" style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
              <span className="text-2xl sm:text-4xl font-bold font-serif" style={{ color: colors.text }}>
                {String(hours).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs uppercase tracking-wider mt-1" style={{ color: colors.textMuted }}>
                Saat
              </span>
            </div>

            {/* Minutes */}
            <div className="p-3 sm:p-5 rounded-2xl border shadow-xs flex flex-col items-center" style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
              <span className="text-2xl sm:text-4xl font-bold font-serif" style={{ color: colors.text }}>
                {String(minutes).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs uppercase tracking-wider mt-1" style={{ color: colors.textMuted }}>
                Dakika
              </span>
            </div>

            {/* Seconds */}
            <div className="p-3 sm:p-5 rounded-2xl border shadow-xs flex flex-col items-center" style={{ backgroundColor: `${colors.primary}1A`, borderColor: colors.primary }}>
              <span className="text-2xl sm:text-4xl font-bold font-serif animate-pulse" style={{ color: colors.primary }}>
                {String(seconds).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs uppercase tracking-wider mt-1" style={{ color: colors.textMuted }}>
                Saniye
              </span>
            </div>
          </div>
        </section>

        {/* ================= WEDDING & KINA PROGRAM DETAILS ================= */}
        <section className="px-6 sm:px-10 py-10 space-y-6 animate-stagger-4">
          <div className="text-center">
            <span className="tracking-[0.25em] text-xs font-bold uppercase mb-1 block" style={{ color: colors.primary }}>
              Program Akışı
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif" style={{ color: colors.text }}>
              Tören &amp; Etkinlik Bilgileri
            </h2>
          </div>

          <div className={`grid grid-cols-1 ${config.kinaDate ? 'md:grid-cols-2' : ''} gap-6`}>
            {/* DÜĞÜN TÖRENİ CARD */}
            <div className="p-6 rounded-2xl border-2 shadow-xs relative overflow-hidden" style={{ backgroundColor: colors.surface, borderColor: colors.primary }}>
              <div className="absolute top-0 right-0 text-white text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-bl-xl shadow-xs" style={{ backgroundColor: colors.primary }}>
                Düğün
              </div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${colors.primary}20`, color: colors.primary }}>
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xl font-medium font-serif" style={{ color: colors.text }}>Düğün Töreni</h3>
                  <p className="text-xs font-bold uppercase tracking-wider" style={{ color: colors.primary }}>{config.dateFormatted} • {config.timeFormatted}</p>
                </div>
              </div>
              <p className="text-sm font-serif border-t pt-3 flex items-start gap-2" style={{ color: colors.text, borderColor: colors.cardBorder }}>
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: colors.primary }} />
                <span><strong>{config.venueName}:</strong> {config.venueAddress}</span>
              </p>
            </div>

            {/* KINA GECESİ CARD */}
            {config.kinaDate && (
              <div className="p-6 rounded-2xl border shadow-xs relative overflow-hidden" style={{ backgroundColor: colors.surface, borderColor: colors.cardBorder }}>
                <div className="absolute top-0 right-0 text-white text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-bl-xl shadow-xs" style={{ backgroundColor: colors.accent }}>
                  Kına Gecesi
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: `${colors.accent}20`, color: colors.accent }}>
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xl font-medium font-serif" style={{ color: colors.text }}>Kına Gecesi</h3>
                    <p className="text-xs font-bold uppercase tracking-wider" style={{ color: colors.accent }}>{config.kinaDate}</p>
                  </div>
                </div>
                <p className="text-sm font-serif border-t pt-3 flex items-start gap-2" style={{ color: colors.text, borderColor: colors.cardBorder }}>
                  <MapPin className="w-4 h-4 shrink-0 mt-0.5" style={{ color: colors.accent }} />
                  <span>{config.kinaLocation}</span>
                </p>
              </div>
            )}
          </div>
        </section>

        {/* ================= IBAN / TAKI HEDİYE SECTION ================= */}
        {config.ibanNumber && config.ibanNumber.trim() !== "" && (
          <section className="px-6 py-8">
            <div className="p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden border" style={{ backgroundColor: colors.buttonBg, color: colors.buttonText, borderColor: colors.primary }}>
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <Landmark className="w-32 h-32" />
              </div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <Gift className="w-5 h-5" />
                  <span className="text-xs font-bold uppercase tracking-widest opacity-90">
                    Hediye / Takı Hesabı
                  </span>
                </div>

                <h3 className="font-serif text-2xl mb-1 text-white">
                  Tebrik &amp; Armağan Detayları
                </h3>
                <p className="text-xs font-light text-white/70 mb-6 leading-relaxed">
                  Uzaktan tebriklerini iletmek veya hediye sunmak isteyen misafirlerimiz için hesap bilgimiz aşağıdadır.
                </p>

                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-3">
                  {config.ibanHolder && (
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-white/70">Alıcı / Hesap Sahibi:</span>
                      <span className="font-medium text-amber-300">{config.ibanHolder}</span>
                    </div>
                  )}

                  <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="font-mono text-sm sm:text-base font-bold tracking-wider text-amber-200 break-all">
                      {config.ibanNumber}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (config.ibanNumber) {
                          navigator.clipboard.writeText(config.ibanNumber);
                          setIbanCopied(true);
                          setTimeout(() => setIbanCopied(false), 2500);
                        }
                      }}
                      className="px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-md shrink-0 bg-white text-gray-900 hover:bg-amber-100"
                    >
                      {ibanCopied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-600" /> Kopyalandı!
                        </>
                      ) : (
                        <>
                          <Copy className="w-4 h-4" /> IBAN'ı Kopyala
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* ================= VENUE & MAP SECTION ================= */}
        <section className="px-6 py-10 my-4 border-y" style={{ backgroundColor: `${colors.primary}0A`, borderColor: colors.cardBorder }}>
          <div className="text-center mb-6">
            <span className="tracking-[0.25em] text-xs font-bold uppercase mb-1 block" style={{ color: colors.primary }}>
              Ulaşım
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl" style={{ color: colors.text }}>Mekanımız</h2>
            <p className="text-sm font-light mt-1" style={{ color: colors.textMuted }}>{config.venueAddress}</p>
          </div>

          <div className="relative rounded-2xl overflow-hidden shadow-md border mb-6 bg-slate-100 h-56" style={{ borderColor: colors.cardBorder }}>
            <iframe
              title="Mekan Haritası"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              src={`https://maps.google.com/maps?q=${encodeURIComponent(config.venueName + " " + config.venueAddress)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
            />
          </div>

          <a 
            href={config.mapNavUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2.5 w-full py-4 text-white rounded-2xl font-medium transition-all shadow-md transform hover:-translate-y-0.5"
            style={{ backgroundColor: colors.buttonBg, color: colors.buttonText }}
          >
            <Navigation className="w-5 h-5" />
            <span>Google Maps ile Yol Tarifi Al</span>
          </a>
        </section>

        {/* ================= PHOTO GALLERY ================= */}
        <section className="px-6 py-10">
          <div className="text-center mb-8">
            <span className="tracking-[0.25em] text-xs font-bold uppercase mb-1 block" style={{ color: colors.primary }}>
              Anılarımız
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl" style={{ color: colors.text }}>Fotoğraf Galerisi</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {config.gallery.map((item, idx) => (
              <div 
                key={item.id}
                onClick={() => openLightbox(idx)}
                className={`relative rounded-2xl overflow-hidden shadow-xs border group cursor-pointer bg-slate-100 ${
                  item.aspectRatio === 'tall' ? 'row-span-2 h-72 sm:h-80' : 'h-36 sm:h-40'
                }`}
                style={{ borderColor: colors.cardBorder }}
              >
                <img 
                  src={item.url} 
                  alt={item.caption || "Düğün Fotoğrafı"} 
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3">
                  <p className="text-white text-xs font-serif line-clamp-1">{item.caption || "Büyütmek için tıklayın"}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* LIGHTBOX MODAL */}
        {selectedImageIndex !== null && (
          <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
            <button 
              onClick={closeLightbox}
              className="absolute top-6 right-6 text-white hover:text-amber-400 p-2 rounded-full bg-white/10 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <button 
              onClick={prevImage}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-amber-400 p-3 rounded-full bg-white/10 transition-colors"
            >
              <ChevronLeft className="w-6 h-6" />
            </button>

            <div className="max-w-md w-full text-center">
              <img 
                src={config.gallery[selectedImageIndex].url} 
                alt="Büyük Fotoğraf" 
                className="max-h-[75vh] mx-auto rounded-2xl shadow-2xl object-contain"
              />
              {config.gallery[selectedImageIndex].caption && (
                <p className="text-white/80 font-serif text-sm mt-4 italic">
                  {config.gallery[selectedImageIndex].caption}
                </p>
              )}
            </div>

            <button 
              onClick={nextImage}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-amber-400 p-3 rounded-full bg-white/10 transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        )}

        {/* ================= EVENT SCHEDULE TIMELINE ================= */}
        <section className="px-6 py-12" style={{ backgroundColor: `${colors.primary}05` }}>
          <div className="text-center mb-10">
            <span className="tracking-[0.25em] text-xs font-bold uppercase mb-1 block" style={{ color: colors.primary }}>
              Program Akışı
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl" style={{ color: colors.text }}>Etkinlik Programı</h2>
          </div>

          <div className="relative border-l-2 ml-4 sm:ml-8 space-y-8 pl-6 sm:pl-8" style={{ borderColor: `${colors.primary}40` }}>
            {config.timeline.map((item, index) => (
              <div key={index} className="relative group">
                <div className="absolute -left-[31px] sm:-left-[39px] top-1 w-5 h-5 rounded-full border-4 border-white shadow-md group-hover:scale-125 transition-transform" style={{ backgroundColor: colors.primary }} />
                
                <span className="inline-block px-3 py-1 text-xs font-bold rounded-full mb-1" style={{ backgroundColor: `${colors.primary}20`, color: colors.primary }}>
                  {item.year}
                </span>
                <h3 className="font-serif text-lg sm:text-xl font-medium" style={{ color: colors.text }}>
                  {item.title}
                </h3>
                {item.description && (
                  <p className="text-xs sm:text-sm font-light mt-1 leading-relaxed" style={{ color: colors.textMuted }}>
                    {item.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ================= LIVE MEMORY WALL BANNER ================= */}
        <section className="px-6 py-8">
          <div className="p-6 sm:p-8 rounded-3xl border text-center relative overflow-hidden shadow-xs" style={{ backgroundColor: `${colors.primary}0D`, borderColor: colors.cardBorder }}>
            <Camera className="w-10 h-10 mx-auto mb-3 animate-float-slow" style={{ color: colors.primary }} />
            <h3 className="font-serif text-2xl mb-2" style={{ color: colors.text }}>Canlı Anı Albümü</h3>
            <p className="text-xs sm:text-sm font-light mb-6 leading-relaxed" style={{ color: colors.textMuted }}>
              Düğün günü çektiğiniz en özel kareleri salondaki canlı ekranda paylaşın ve dijital anı defterimize kaydedin!
            </p>
            <Link 
              to={`/ani-duvari/${activeSlug}`}
              className="inline-flex items-center gap-2 text-white px-6 py-3 rounded-full font-medium text-xs uppercase tracking-wider transition-all shadow-md transform hover:scale-105"
              style={{ backgroundColor: colors.buttonBg, color: colors.buttonText }}
            >
              Fotoğraf Yükle <Send className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* ================= RSVP FORM ================= */}
        <section className="px-6 py-12">
          <div className="text-center mb-8">
            <span className="tracking-[0.25em] text-xs font-bold uppercase mb-1 block" style={{ color: colors.primary }}>
              RSVP
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl" style={{ color: colors.text }}>Katılımınızı Bildirin</h2>
            <p className="text-xs sm:text-sm font-light mt-1" style={{ color: colors.textMuted }}>
              Lütfen katılım durumunuzu en geç 1 Eylül tarihine kadar iletiniz.
            </p>
          </div>

          {isSubmitted ? (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 p-8 rounded-2xl text-center space-y-3 shadow-xs animate-fade-in">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h4 className="font-serif text-2xl font-medium">Teşekkür Ederiz ❤️</h4>
              <p className="text-sm font-light text-emerald-800">
                Katılım yanıtınız bize ulaştı. Bu özel günü sizinle paylaşmayı heyecanla bekliyoruz!
              </p>
            </div>
          ) : (
            <form onSubmit={handleRsvpSubmit} className="space-y-4 p-6 rounded-2xl border" style={{ backgroundColor: `${colors.primary}08`, borderColor: colors.cardBorder }}>
              
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: colors.textMuted }}>
                  Adınız Soyadınız *
                </label>
                <input 
                  required
                  type="text" 
                  placeholder="Örn: Mehmet Yılmaz"
                  className="w-full bg-white border rounded-xl px-4 py-3 text-sm focus:outline-none transition-all"
                  style={{ borderColor: colors.cardBorder }}
                  value={rsvpData.name}
                  onChange={e => setRsvpData({...rsvpData, name: e.target.value})}
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: colors.textMuted }}>
                  Katılım Durumunuz *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRsvpData({...rsvpData, status: 'katilacagim'})}
                    className="py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all shadow-2xs"
                    style={{
                      backgroundColor: rsvpData.status === 'katilacagim' ? colors.buttonBg : colors.surface,
                      color: rsvpData.status === 'katilacagim' ? colors.buttonText : colors.text,
                      borderColor: colors.cardBorder
                    }}
                  >
                    Katılacağım
                  </button>
                  <button
                    type="button"
                    onClick={() => setRsvpData({...rsvpData, status: 'katilamayacagim'})}
                    className={`py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all shadow-2xs ${
                      rsvpData.status === 'katilamayacagim' 
                        ? 'bg-rose-600 text-white border-rose-600' 
                        : 'bg-white text-gray-800 border-gray-200'
                    }`}
                  >
                    Katılamayacağım
                  </button>
                </div>
              </div>

              {rsvpData.status === 'katilacagim' && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: colors.textMuted }}>
                    Gelecek Kişi Sayısı
                  </label>
                  <select 
                    className="w-full bg-white border rounded-xl px-4 py-3 text-sm focus:outline-none transition-all"
                    style={{ borderColor: colors.cardBorder }}
                    value={rsvpData.count}
                    onChange={e => setRsvpData({...rsvpData, count: e.target.value})}
                  >
                    <option value="1">1 Kişi (Yalnız katılacağım)</option>
                    <option value="2">2 Kişi</option>
                    <option value="3">3 Kişi</option>
                    <option value="4">4 Kişi</option>
                    <option value="5">5+ Kişi (Ailece)</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider mb-1.5" style={{ color: colors.textMuted }}>
                  Çifte Notunuz (İsteğe Bağlı)
                </label>
                <textarea 
                  rows={3}
                  placeholder="Sevgi dolu dileklerinizi iletebilirsiniz..."
                  className="w-full bg-white border rounded-xl px-4 py-3 text-sm focus:outline-none transition-all resize-none"
                  style={{ borderColor: colors.cardBorder }}
                  value={rsvpData.notes}
                  onChange={e => setRsvpData({...rsvpData, notes: e.target.value})}
                />
              </div>

              <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md mt-2 flex items-center justify-center gap-2 transform hover:scale-[1.01]"
                style={{ backgroundColor: colors.buttonBg, color: colors.buttonText }}
              >
                {isSubmitting ? "Gönderiliyor..." : "Yanıtı Gönder"}
              </button>

            </form>
          )}
        </section>

        {/* FOOTER */}
        <footer className="text-center py-8 text-xs font-sans border-t" style={{ borderColor: colors.cardBorder, color: colors.textMuted }}>
          <p>© 2026 Polimersoft Dijital Düğün Davetiyesi</p>
          <p className="mt-1 font-serif italic" style={{ color: colors.primary }}>Sevgiyle Tasarlandı</p>
        </footer>

      </main>

      {/* STAGGERED FADE IN KEYFRAME STYLES */}
      <style>{`
        .animate-stagger-1 { animation: fadeInUp 0.8s ease-out 0.15s both; }
        .animate-stagger-2 { animation: fadeInUp 0.8s ease-out 0.30s both; }
        .animate-stagger-3 { animation: fadeInUp 0.8s ease-out 0.45s both; }
        .animate-stagger-4 { animation: fadeInUp 0.8s ease-out 0.60s both; }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(24px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>

    </ThemeInjector>
  );
}
