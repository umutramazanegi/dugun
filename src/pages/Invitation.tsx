import { useState, useEffect, useRef, type FormEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { 
  MapPin, Clock, Calendar, Heart, Camera, Send, Music, VolumeX, Volume2, 
  ArrowLeft, Navigation, Sparkles, ChevronLeft, ChevronRight, X, CheckCircle2, 
  Users, MessageSquare, Compass, Sun, Copy, Check, CreditCard, Gift, Landmark,
  Mail, Play
} from "lucide-react";
import { format, differenceInSeconds } from "date-fns";
import { tr } from "date-fns/locale";
import { defaultWeddingConfigs, type WeddingConfig } from "../data/weddingConfigs";
import { formatAudioUrl } from "../lib/utils";

export function Invitation() {
  const { slug } = useParams<{ slug: string }>();
  const activeSlug = slug || "umut-ayse";

  // Configuration state
  const [config, setConfig] = useState<WeddingConfig>(
    defaultWeddingConfigs[activeSlug] || defaultWeddingConfigs['umut-ayse']
  );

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
    status: "katilacagim", // katilacagim | katilamayacagim
    count: "1",
    notes: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Load backend or fallback data
  useEffect(() => {
    fetch(`/api/invitations/${activeSlug}`)
      .then(res => res.json())
      .then(data => {
        if (!data.error && data.brideName) {
          // Merge database record with rich config defaults
          const baseConfig = defaultWeddingConfigs[activeSlug] || defaultWeddingConfigs['umut-ayse'];
          
          let dateStr = baseConfig.dateFormatted;
          let timeStr = baseConfig.timeFormatted;
          if (data.weddingDate) {
            try {
              const d = new Date(data.weddingDate);
              dateStr = format(d, 'd MMMM yyyy', { locale: tr });
              timeStr = format(d, 'HH:mm');
            } catch (e) {}
          }

          setConfig({
            ...baseConfig,
            slug: data.slug || activeSlug,
            brideName: data.brideName || baseConfig.brideName,
            groomName: data.groomName || baseConfig.groomName,
            brideParents: data.brideParents || baseConfig.brideParents || "Fatma & Ali Yılmaz",
            groomParents: data.groomParents || baseConfig.groomParents || "Aysel & Hasan Demir",
            coupleDisplay: `${data.brideName || baseConfig.brideName} & ${data.groomName || baseConfig.groomName}`,
            venueName: data.location || baseConfig.venueName,
            weddingDateIso: data.weddingDate || baseConfig.weddingDateIso,
            dateFormatted: dateStr,
            timeFormatted: timeStr,
            kinaDate: data.kinaDate || baseConfig.kinaDate || "14 Eylül 2026 - 19:00",
            kinaLocation: data.kinaLocation || baseConfig.kinaLocation || "Lale Sultan Kına Salonu, Beşiktaş",
            ibanNumber: data.ibanNumber !== undefined && data.ibanNumber !== null ? data.ibanNumber : (baseConfig.ibanNumber || ""),
            ibanHolder: data.ibanHolder !== undefined && data.ibanHolder !== null ? data.ibanHolder : (baseConfig.ibanHolder || ""),
            audioUrl: data.audioUrl || baseConfig.audioUrl,
            templateId: data.templateId || baseConfig.templateId || 'gokyuzu'
          });
        }
      })
      .catch(() => {
        // Fallback to rich template config
        if (defaultWeddingConfigs[activeSlug]) {
          setConfig(defaultWeddingConfigs[activeSlug]);
        }
      });
  }, [activeSlug]);

  // Audio setup & Autoplay attempt
  useEffect(() => {
    if (config.audioUrl) {
      const playableSrc = formatAudioUrl(config.audioUrl);
      const audio = new Audio(playableSrc);
      audio.loop = true;
      audioRef.current = audio;

      // Attempt immediate autoplay
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => setIsPlaying(true))
          .catch(() => setIsPlaying(false));
      }
    }
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [config.audioUrl]);

  // Global first-interaction audio unlocker
  useEffect(() => {
    const unlockAudio = () => {
      if (audioRef.current && audioRef.current.paused) {
        audioRef.current.play()
          .then(() => setIsPlaying(true))
          .catch(() => {});
      }
    };

    window.addEventListener("click", unlockAudio, { once: true });
    window.addEventListener("touchstart", unlockAudio, { once: true });

    return () => {
      window.removeEventListener("click", unlockAudio);
      window.removeEventListener("touchstart", unlockAudio);
    };
  }, []);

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

  // Calculate days, hours, minutes, seconds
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
        audioRef.current.play().catch(e => console.log("Audio autoplay prevented:", e));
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

  // Lightbox handlers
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

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-brand-slate font-sans relative overflow-x-hidden selection:bg-brand-gold/20">
      
      {/* 1. TOP STICKY BAR (Template Preview Header) */}
      <div className="sticky top-0 z-50 bg-brand-slate/95 backdrop-blur-md text-white px-4 py-3 flex items-center justify-between shadow-lg text-xs sm:text-sm">
        <Link to="/sablonlar" className="flex items-center gap-1.5 text-brand-ivory hover:text-brand-gold transition-colors font-medium">
          <ArrowLeft className="w-4 h-4" /> Tüm Şablonlar
        </Link>
        <span className="font-serif tracking-wider font-medium hidden sm:inline text-brand-gold">
          {config.templateName || "Gökyüzü & Doğa Şablonu"}
        </span>
        <Link 
          to={`/siparis?sablon=${config.templateId || 'gokyuzu'}`} 
          className="bg-brand-gold hover:bg-brand-gold-light text-white px-4 py-1.5 rounded-full font-bold text-xs uppercase tracking-wider transition-all transform hover:scale-105 shadow-md flex items-center gap-1"
        >
          <Sparkles className="w-3.5 h-3.5" /> Bu Şablonu Seç
        </Link>
      </div>

      {/* 2. FLOATING BACKGROUND SKY ANIMATIONS */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-30">
        {/* Soft Cloud 1 */}
        <div className="absolute top-12 left-[-10%] w-96 h-48 bg-gradient-to-r from-blue-100/40 via-sky-200/30 to-transparent rounded-full blur-3xl animate-cloud-drift" />
        {/* Soft Cloud 2 */}
        <div className="absolute top-[40%] right-[-10%] w-[500px] h-64 bg-gradient-to-l from-rose-100/40 via-amber-100/30 to-transparent rounded-full blur-3xl animate-cloud-drift" style={{ animationDuration: '38s' }} />
        {/* Subtle Star Particles */}
        <div className="absolute top-[20%] left-[20%] w-2 h-2 bg-brand-gold/40 rounded-full animate-pulse-glow" />
        <div className="absolute top-[35%] right-[25%] w-1.5 h-1.5 bg-brand-gold/50 rounded-full animate-pulse-glow" style={{ animationDelay: '1.5s' }} />
        <div className="absolute top-[65%] left-[15%] w-2 h-2 bg-brand-rose/40 rounded-full animate-pulse-glow" style={{ animationDelay: '2.5s' }} />
      </div>

      {/* FLOATING MUSIC CONTROLLER */}
      {config.audioUrl && (
        <button 
          onClick={toggleAudio}
          title={isPlaying ? "Müziği Durdur" : "Arka Plan Müziğini Başlat"}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 bg-white/90 backdrop-blur-md rounded-full shadow-2xl flex items-center justify-center text-brand-gold border-2 border-brand-gold/30 hover:bg-brand-gold hover:text-white transition-all transform hover:scale-110 active:scale-95 group"
        >
          <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-gold opacity-75 ${isPlaying ? 'block' : 'hidden'}`}></span>
            <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-brand-gold"></span>
          </span>
          {isPlaying ? (
            <VolumeX className="w-6 h-6 animate-pulse" />
          ) : (
            <Volume2 className="w-6 h-6 group-hover:animate-bounce" />
          )}
        </button>
      )}

      {/* MAIN CONTAINER (Expanded Mobile & Desktop Layout Frame) */}
      <main className="relative z-10 max-w-lg sm:max-w-2xl md:max-w-3xl lg:max-w-4xl mx-auto min-h-screen bg-white/90 backdrop-blur-md shadow-2xl border-x border-brand-gold/10 pb-20">
        
        {/* ================= HERO SECTION ================= */}
        <section className="relative min-h-[85vh] flex flex-col justify-between items-center text-center px-6 sm:px-12 pt-12 pb-16 overflow-hidden">
          
          {/* Subtle Decorative Arch Header */}
          <div className="w-full flex flex-col items-center animate-float-slow">
            <span className="text-brand-gold tracking-[0.35em] text-[11px] sm:text-xs font-semibold uppercase mb-2 flex items-center gap-2">
              <span className="w-6 h-[1px] bg-brand-gold/40"></span>
              {config.heroTagline}
              <span className="w-6 h-[1px] bg-brand-gold/40"></span>
            </span>
            <div className="w-12 h-[1px] bg-brand-gold/20 my-1"></div>
          </div>

          {/* Couple Names */}
          <div className="my-6">
            <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl text-brand-slate tracking-tight leading-tight mb-2">
              {config.brideName}
            </h1>
            <div className="my-2 flex items-center justify-center gap-4 text-brand-gold">
              <span className="w-12 h-[1px] bg-brand-gold/30"></span>
              <span className="font-serif italic text-3xl sm:text-4xl font-light">&</span>
              <span className="w-12 h-[1px] bg-brand-gold/30"></span>
            </div>
            <h1 className="font-serif text-5xl sm:text-6xl md:text-7xl text-brand-slate tracking-tight leading-tight">
              {config.groomName}
            </h1>
          </div>

          {/* Hero Couple Photo Frame */}
          <div className="relative my-6 w-64 h-80 sm:w-80 sm:h-[420px] md:w-96 md:h-[480px] rounded-t-full rounded-b-3xl overflow-hidden border-4 border-white shadow-2xl p-1 bg-gradient-to-b from-brand-gold/30 via-brand-rose/20 to-white/80 transform hover:scale-[1.02] transition-transform duration-500">
            <img 
              src={config.heroPhotoUrl} 
              alt={config.coupleDisplay} 
              className="w-full h-full object-cover rounded-t-full rounded-b-2xl"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
            <div className="absolute bottom-4 left-0 right-0 text-white font-serif italic text-sm sm:text-base tracking-widest text-center">
              Aşkla, Sonsuzluğa...
            </div>
          </div>

          {/* Date & Location Highlights */}
          <div className="w-full space-y-4 pt-4 max-w-xl mx-auto">
            <p className="text-brand-slate-light font-sans text-sm sm:text-base md:text-lg font-light px-4 leading-relaxed">
              "Bu özel günümüzde sizleri de aramızda görmekten mutluluk duyarız."
            </p>
            
            <div className="inline-flex items-center gap-3 sm:gap-4 bg-brand-ivory/80 border border-brand-gold/20 rounded-full px-6 sm:px-8 py-3 shadow-sm text-xs sm:text-sm md:text-base font-serif text-brand-slate">
              <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-brand-gold" />
              <span>{config.dateFormatted}</span>
              <span className="text-brand-gold">•</span>
              <Clock className="w-4 h-4 sm:w-5 sm:h-5 text-brand-gold" />
              <span>{config.timeFormatted}</span>
            </div>
          </div>

        </section>

        {/* ================= INVITATION QUOTE SECTION ================= */}
        <section className="px-8 sm:px-12 py-12 text-center bg-gradient-to-b from-brand-ivory/40 to-white border-y border-brand-gold/10 relative">
          <div className="max-w-2xl mx-auto">
            <Sparkles className="w-7 h-7 text-brand-gold mx-auto mb-4 opacity-75" />
            <p className="font-serif italic text-lg sm:text-xl md:text-2xl text-brand-slate leading-relaxed">
              "{config.invitationText}"
            </p>
            <div className="w-24 h-[2px] bg-brand-gold/30 mx-auto mt-6"></div>
          </div>

          {/* PARENTS / AILELERIMIZ SECTION */}
          {(config.brideParents || config.groomParents) && (
            <div className="mt-10 pt-8 border-t border-brand-gold/15 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
              <div className="bg-white/80 p-5 rounded-2xl border border-brand-gold/10 shadow-sm text-center">
                <span className="text-[11px] font-bold uppercase tracking-widest text-brand-gold block mb-1">Gelin Ailesi</span>
                <p className="font-serif text-base font-medium text-brand-slate">{config.brideParents || "Yılmaz Ailesi"}</p>
              </div>
              <div className="bg-white/80 p-5 rounded-2xl border border-brand-gold/10 shadow-sm text-center">
                <span className="text-[11px] font-bold uppercase tracking-widest text-brand-gold block mb-1">Damat Ailesi</span>
                <p className="font-serif text-base font-medium text-brand-slate">{config.groomParents || "Demir Ailesi"}</p>
              </div>
            </div>
          )}
        </section>

        {/* ================= REAL-TIME COUNTDOWN ================= */}
        <section className="px-6 py-12 text-center relative">
          <span className="text-brand-gold tracking-[0.25em] text-xs font-bold uppercase mb-2 block">
            Büyük Günü Bekliyoruz
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl text-brand-slate mb-8">
            Düğün Gününe Kalan Zaman
          </h2>

          <div className="grid grid-cols-4 gap-2 sm:gap-4 max-w-xl mx-auto">
            {/* Days */}
            <div className="bg-gradient-to-b from-brand-ivory to-white p-3 sm:p-5 rounded-2xl border border-brand-gold/20 shadow-sm flex flex-col items-center">
              <span className="font-serif text-2xl sm:text-4xl font-bold text-brand-slate">
                {String(days).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs font-sans text-brand-slate/60 uppercase tracking-wider mt-1">
                Gün
              </span>
            </div>

            {/* Hours */}
            <div className="bg-gradient-to-b from-brand-ivory to-white p-3 sm:p-5 rounded-2xl border border-brand-gold/20 shadow-sm flex flex-col items-center">
              <span className="font-serif text-2xl sm:text-4xl font-bold text-brand-slate">
                {String(hours).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs font-sans text-brand-slate/60 uppercase tracking-wider mt-1">
                Saat
              </span>
            </div>

            {/* Minutes */}
            <div className="bg-gradient-to-b from-brand-ivory to-white p-3 sm:p-5 rounded-2xl border border-brand-gold/20 shadow-sm flex flex-col items-center">
              <span className="font-serif text-2xl sm:text-4xl font-bold text-brand-slate">
                {String(minutes).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs font-sans text-brand-slate/60 uppercase tracking-wider mt-1">
                Dakika
              </span>
            </div>

            {/* Seconds */}
            <div className="bg-gradient-to-b from-brand-ivory to-white p-3 sm:p-5 rounded-2xl border border-brand-gold/20 shadow-sm flex flex-col items-center bg-brand-gold/5 border-brand-gold/40">
              <span className="font-serif text-2xl sm:text-4xl font-bold text-brand-gold animate-pulse">
                {String(seconds).padStart(2, '0')}
              </span>
              <span className="text-[10px] sm:text-xs font-sans text-brand-slate/60 uppercase tracking-wider mt-1">
                Saniye
              </span>
            </div>
          </div>
        </section>

        {/* ================= WEDDING & KINA PROGRAM DETAILS ================= */}
        <section className="px-6 sm:px-10 py-10 space-y-6">
          <div className="text-center">
            <span className="text-brand-gold tracking-[0.25em] text-xs font-bold uppercase mb-1 block">
              Program Akışı
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-brand-slate">
              Tören & Etkinlik Bilgileri
            </h2>
          </div>

          <div className={`grid grid-cols-1 ${config.kinaDate ? 'md:grid-cols-2' : ''} gap-6`}>
            {/* DÜĞÜN TÖRENİ CARD */}
            <div className="bg-gradient-to-br from-white via-brand-ivory/50 to-white p-6 rounded-2xl border-2 border-brand-gold/25 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-brand-gold text-white text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-bl-xl shadow-xs">
                Düğün
              </div>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-brand-gold/15 rounded-xl flex items-center justify-center text-brand-gold">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-xl font-medium text-brand-slate">Düğün Töreni</h3>
                  <p className="text-xs text-brand-gold font-bold uppercase tracking-wider">{config.dateFormatted} • {config.timeFormatted}</p>
                </div>
              </div>
              <p className="text-sm font-serif text-brand-slate border-t border-brand-gold/10 pt-3 flex items-start gap-2">
                <MapPin className="w-4 h-4 text-brand-gold shrink-0 mt-0.5" />
                <span><strong>{config.venueName}:</strong> {config.venueAddress}</span>
              </p>
            </div>

            {/* KINA GECESİ CARD */}
            {config.kinaDate && (
              <div className="bg-gradient-to-br from-rose-50/50 via-white to-amber-50/30 p-6 rounded-2xl border border-rose-200/80 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 bg-rose-600 text-white text-[10px] uppercase tracking-widest font-bold px-3 py-1 rounded-bl-xl shadow-xs">
                  Kına Gecesi
                </div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-10 h-10 bg-rose-100 rounded-xl flex items-center justify-center text-rose-600">
                    <Sparkles className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-serif text-xl font-medium text-brand-slate">Kına Gecesi</h3>
                    <p className="text-xs text-rose-600 font-bold uppercase tracking-wider">{config.kinaDate}</p>
                  </div>
                </div>
                <p className="text-sm font-serif text-brand-slate border-t border-rose-100 pt-3 flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{config.kinaLocation}</span>
                </p>
              </div>
            )}
          </div>
        </section>

        {/* ================= IBAN / TAKI HEDİYE HESABI SECTION ================= */}
        {config.ibanNumber && config.ibanNumber.trim() !== "" && (
          <section className="px-6 py-8">
            <div className="bg-gradient-to-br from-brand-slate via-slate-800 to-brand-slate text-white p-6 sm:p-8 rounded-3xl shadow-xl relative overflow-hidden border border-brand-gold/30">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <Landmark className="w-32 h-32 text-brand-gold" />
              </div>
              
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-2">
                  <Gift className="w-5 h-5 text-brand-gold" />
                  <span className="text-brand-gold text-xs font-bold uppercase tracking-widest">
                    Hediye / Takı Hesabı
                  </span>
                </div>

                <h3 className="font-serif text-2xl mb-1 text-white">
                  Tebrik & Armağan Detayları
                </h3>
                <p className="text-xs font-light text-white/70 mb-6 leading-relaxed">
                  Uzaktan tebriklerini iletmek veya hediye sunmak isteyen misafirlerimiz için hesap bilgimiz aşağıdadır.
                </p>

                <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/15 space-y-3">
                  {config.ibanHolder && (
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-white/60">Alıcı / Hesap Sahibi:</span>
                      <span className="font-medium text-brand-gold">{config.ibanHolder}</span>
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
                      className="bg-brand-gold hover:bg-brand-gold-light text-white px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all flex items-center justify-center gap-1.5 shadow-md shrink-0"
                    >
                      {ibanCopied ? (
                        <>
                          <Check className="w-4 h-4 text-emerald-300" /> Kopyalandı!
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
        <section className="px-6 py-10 my-4 bg-brand-ivory/40 border-y border-brand-gold/10">
          <div className="text-center mb-6">
            <span className="text-brand-gold tracking-[0.25em] text-xs font-bold uppercase mb-1 block">
              Ulaşım
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-brand-slate">Mekanımız</h2>
            <p className="text-sm font-light text-brand-slate/70 mt-1">{config.venueAddress}</p>
          </div>

          {/* Embedded Map Visual */}
          <div className="relative rounded-2xl overflow-hidden shadow-md border border-brand-gold/20 mb-6 bg-slate-100 h-56">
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

          {/* Navigation Button */}
          <a 
            href={config.mapNavUrl}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-2.5 w-full py-4 bg-brand-slate hover:bg-brand-slate-light text-white rounded-2xl font-medium transition-all shadow-md transform hover:-translate-y-0.5"
          >
            <Navigation className="w-5 h-5 text-brand-gold" />
            <span>Google Maps ile Yol Tarifi Al</span>
          </a>
        </section>

        {/* ================= PHOTO GALLERY ================= */}
        <section className="px-6 py-10">
          <div className="text-center mb-8">
            <span className="text-brand-gold tracking-[0.25em] text-xs font-bold uppercase mb-1 block">
              Anılarımız
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-brand-slate">Fotoğraf Galerisi</h2>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {config.gallery.map((item, idx) => (
              <div 
                key={item.id}
                onClick={() => openLightbox(idx)}
                className={`relative rounded-2xl overflow-hidden shadow-sm border border-brand-gold/10 group cursor-pointer bg-slate-100 ${
                  item.aspectRatio === 'tall' ? 'row-span-2 h-72 sm:h-80' : 'h-36 sm:h-40'
                }`}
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
              className="absolute top-6 right-6 text-white hover:text-brand-gold p-2 rounded-full bg-white/10 transition-colors"
            >
              <X className="w-6 h-6" />
            </button>

            <button 
              onClick={prevImage}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:text-brand-gold p-3 rounded-full bg-white/10 transition-colors"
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
              className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:text-brand-gold p-3 rounded-full bg-white/10 transition-colors"
            >
              <ChevronRight className="w-6 h-6" />
            </button>
          </div>
        )}

        {/* ================= OUR STORY TIMELINE ================= */}
        <section className="px-6 py-12 bg-gradient-to-b from-white via-brand-ivory/30 to-white">
          <div className="text-center mb-10">
            <span className="text-brand-gold tracking-[0.25em] text-xs font-bold uppercase mb-1 block">
              Aşk Yolculuğumuz
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-brand-slate">Bizim Hikayemiz</h2>
          </div>

          <div className="relative border-l-2 border-brand-gold/30 ml-4 sm:ml-8 space-y-8 pl-6 sm:pl-8">
            {config.timeline.map((item, index) => (
              <div key={index} className="relative group">
                {/* Timeline Dot */}
                <div className="absolute -left-[31px] sm:-left-[39px] top-1 w-5 h-5 rounded-full bg-brand-gold border-4 border-white shadow-md group-hover:scale-125 transition-transform"></div>
                
                <span className="inline-block px-3 py-1 bg-brand-gold/10 text-brand-gold text-xs font-bold rounded-full mb-1">
                  {item.year}
                </span>
                <h3 className="font-serif text-lg sm:text-xl text-brand-slate font-medium">
                  {item.title}
                </h3>
                {item.description && (
                  <p className="text-xs sm:text-sm text-brand-slate/70 font-light mt-1 leading-relaxed">
                    {item.description}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ================= LIVE MEMORY WALL BANNER ================= */}
        <section className="px-6 py-8">
          <div className="bg-gradient-to-br from-brand-gold/15 via-brand-rose/15 to-white p-6 sm:p-8 rounded-3xl border border-brand-gold/20 text-center relative overflow-hidden shadow-sm">
            <div className="absolute -right-6 -bottom-6 w-28 h-28 bg-brand-gold/10 rounded-full blur-xl pointer-events-none"></div>
            
            <Camera className="w-10 h-10 text-brand-gold mx-auto mb-3 animate-float-slow" />
            <h3 className="font-serif text-2xl text-brand-slate mb-2">Canlı Anı Albümü</h3>
            <p className="text-xs sm:text-sm text-brand-slate/75 font-light mb-6 leading-relaxed">
              Düğün günü çektiğiniz en özel kareleri salondaki canlı ekranda paylaşın ve dijital anı defterimize kaydedin!
            </p>
            <Link 
              to={`/ani-duvari/${activeSlug}`}
              className="inline-flex items-center gap-2 bg-brand-gold hover:bg-brand-gold-light text-white px-6 py-3 rounded-full font-medium text-xs uppercase tracking-wider transition-all shadow-md transform hover:scale-105"
            >
              Fotoğraf Yükle <Send className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* ================= RSVP FORM (KATILIM FORMU) ================= */}
        <section className="px-6 py-12 bg-white">
          <div className="text-center mb-8">
            <span className="text-brand-gold tracking-[0.25em] text-xs font-bold uppercase mb-1 block">
              RSVP
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl text-brand-slate">Katılımınızı Bildirin</h2>
            <p className="text-xs sm:text-sm font-light text-brand-slate/60 mt-1">
              Lütfen katılım durumunuzu en geç 1 Eylül tarihine kadar iletiniz.
            </p>
          </div>

          {isSubmitted ? (
            <div className="bg-gradient-to-br from-emerald-50 to-teal-50 border border-emerald-200 text-emerald-900 p-8 rounded-2xl text-center space-y-3 shadow-sm animate-fade-in">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h4 className="font-serif text-2xl font-medium">Teşekkür Ederiz ❤️</h4>
              <p className="text-sm font-light text-emerald-800">
                Katılım yanıtınız bize ulaştı. Bu özel günü sizinle paylaşmayı heyecanla bekliyoruz!
              </p>
            </div>
          ) : (
            <form onSubmit={handleRsvpSubmit} className="space-y-4 bg-brand-ivory/50 p-6 rounded-2xl border border-brand-gold/15">
              
              {/* Ad Soyad */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-slate/70 mb-1.5">
                  Adınız Soyadınız *
                </label>
                <input 
                  required
                  type="text" 
                  placeholder="Örn: Mehmet Yılmaz"
                  className="w-full bg-white border border-brand-gold/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/50 transition-all"
                  value={rsvpData.name}
                  onChange={e => setRsvpData({...rsvpData, name: e.target.value})}
                />
              </div>

              {/* Katılım Durumu */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-slate/70 mb-1.5">
                  Katılım Durumunuz *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRsvpData({...rsvpData, status: 'katilacagim'})}
                    className={`py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all ${
                      rsvpData.status === 'katilacagim' 
                        ? 'bg-brand-gold text-white border-brand-gold shadow-sm' 
                        : 'bg-white text-brand-slate border-brand-gold/20 hover:bg-brand-ivory'
                    }`}
                  >
                    Katılacağım
                  </button>
                  <button
                    type="button"
                    onClick={() => setRsvpData({...rsvpData, status: 'katilamayacagim'})}
                    className={`py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider border transition-all ${
                      rsvpData.status === 'katilamayacagim' 
                        ? 'bg-rose-600 text-white border-rose-600 shadow-sm' 
                        : 'bg-white text-brand-slate border-brand-gold/20 hover:bg-brand-ivory'
                    }`}
                  >
                    Katılamayacağım
                  </button>
                </div>
              </div>

              {/* Kişi Sayısı */}
              {rsvpData.status === 'katilacagim' && (
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-brand-slate/70 mb-1.5">
                    Gelecek Kişi Sayısı
                  </label>
                  <select 
                    className="w-full bg-white border border-brand-gold/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/50 transition-all"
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

              {/* Çifte Not */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-brand-slate/70 mb-1.5">
                  Çifte Notunuz (İsteğe Bağlı)
                </label>
                <textarea 
                  rows={3}
                  placeholder="Sevgi dolu dileklerinizi iletebilirsiniz..."
                  className="w-full bg-white border border-brand-gold/20 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/50 transition-all resize-none"
                  value={rsvpData.notes}
                  onChange={e => setRsvpData({...rsvpData, notes: e.target.value})}
                />
              </div>

              {/* Submit Button */}
              <button 
                type="submit"
                disabled={isSubmitting}
                className="w-full py-4 bg-brand-gold hover:bg-brand-gold-light text-white rounded-xl font-bold text-xs uppercase tracking-wider transition-all shadow-md mt-2 flex items-center justify-center gap-2 transform hover:scale-[1.01]"
              >
                {isSubmitting ? "Gönderiliyor..." : "Yanıtı Gönder"}
              </button>

            </form>
          )}
        </section>

        {/* FOOTER */}
        <footer className="text-center py-8 text-xs text-brand-slate/50 font-sans border-t border-brand-gold/10">
          <p>© 2026 Polimersoft Dijital Düğün Davetiyesi</p>
          <p className="mt-1 font-serif italic text-brand-gold">Sevgiyle Tasarlandı</p>
        </footer>

      </main>

    </div>
  );
}
