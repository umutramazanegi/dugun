import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Camera, Image as ImageIcon, MessageSquare, X, Heart, ArrowLeft, Sparkles } from "lucide-react";
import { memoryWallPosts } from "../data/mockData";
import { defaultWeddingConfigs } from "../data/weddingConfigs";

export function MemoryWall() {
  const { slug } = useParams<{ slug: string }>();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [coupleName, setCoupleName] = useState<string>("");

  const currentSlug = slug || 'umut-ayse';
  const invitationLink = `/davet/${currentSlug}`;

  useEffect(() => {
    // Try to get couple name from local config first
    const baseConfig = defaultWeddingConfigs[currentSlug];
    if (baseConfig) {
      setCoupleName(`${baseConfig.brideName} & ${baseConfig.groomName}`);
    } else {
      // Try fetching from API if custom slug
      fetch(`/api/invitations/${currentSlug}`)
        .then(res => res.ok ? res.json() : null)
        .then(data => {
          if (data && data.brideName) {
            setCoupleName(`${data.brideName} & ${data.groomName}`);
          } else {
            setCoupleName("Düğün Töreni");
          }
        })
        .catch(() => setCoupleName("Düğün Töreni"));
    }
  }, [currentSlug]);
  
  return (
    <div className="min-h-screen bg-brand-ivory pb-12 relative">
      
      {/* Top Navigation Bar with Back Button */}
      <div className="sticky top-0 z-40 bg-brand-slate text-white px-4 py-3 flex items-center justify-between shadow-md">
        <Link 
          to={invitationLink} 
          className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all"
        >
          <ArrowLeft className="w-4 h-4 text-brand-gold" />
          <span>Davetiyeye Dön</span>
        </Link>

        <span className="text-xs sm:text-sm font-serif italic text-brand-gold hidden sm:inline">
          {coupleName ? `${coupleName} • Canlı Anı Duvarı` : 'Canlı Anı Duvarı'}
        </span>

        <button 
          onClick={() => setIsUploadOpen(true)}
          className="bg-brand-gold hover:bg-brand-gold-light text-white px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-xs flex items-center gap-1.5"
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Anı Paylaş</span>
        </button>
      </div>

      {/* Main Container */}
      <div className="p-4 sm:p-8 max-w-7xl mx-auto">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 bg-white/80 backdrop-blur-sm p-6 rounded-3xl border border-brand-gold/15 shadow-sm">
          <div className="flex items-center gap-4">
            <Link 
              to={invitationLink}
              className="p-3 bg-brand-ivory hover:bg-brand-gold/10 text-brand-slate rounded-2xl border border-brand-slate/10 transition-colors shrink-0"
              title="Davetiyeye Dön"
            >
              <ArrowLeft className="w-5 h-5 text-brand-gold" />
            </Link>
            <div>
              <div className="flex items-center gap-2 text-brand-gold text-xs font-bold uppercase tracking-wider mb-0.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Canlı Fotoğraf & Anı Panosu</span>
              </div>
              <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl text-brand-slate">
                {coupleName ? `${coupleName} Anı Duvarı` : 'Canlı Anı Duvarı'}
              </h1>
              <p className="text-xs sm:text-sm text-brand-slate/60 font-light mt-0.5">
                Misafirlerimizin bu özel günümüzde paylaştığı fotoğraflar ve notlar.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link 
              to={invitationLink}
              className="hidden md:inline-flex items-center gap-2 border border-brand-slate/20 text-brand-slate hover:border-brand-gold hover:text-brand-gold px-5 py-2.5 rounded-full font-medium text-sm transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Davetiyeye Dön</span>
            </Link>
            <button 
              onClick={() => setIsUploadOpen(true)}
              className="bg-brand-slate text-white px-6 py-2.5 rounded-full font-medium hover:bg-brand-slate-light transition-colors shadow-md flex items-center gap-2 text-sm"
            >
              <Camera className="w-4 h-4 text-brand-gold" />
              <span>Fotoğraf / Anı Bırak</span>
            </button>
          </div>
        </div>

        {/* Wall Masonry Grid */}
        <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6">
          {memoryWallPosts.map((post) => (
            <div key={post.id} className="break-inside-avoid relative bg-white p-4 pb-6 rounded-sm shadow-xl border border-gray-100 transform transition-transform hover:-translate-y-1 hover:shadow-2xl">
              {/* Polaroid Pin */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-red-400 shadow-sm border border-red-500/20 z-10" />
              
              {post.type === 'image' ? (
                <div className="bg-gray-100 mb-4 overflow-hidden rounded">
                  <img src={post.content} alt="Anı" className="w-full h-auto object-cover" />
                </div>
              ) : (
                <div className="bg-brand-ivory p-6 mb-4 rounded flex items-center justify-center min-h-[150px]">
                  <p className="font-serif text-xl text-center text-brand-slate leading-relaxed">"{post.content}"</p>
                </div>
              )}
              
              <div className="flex justify-between items-end px-2">
                <span className="font-medium text-brand-slate/80">{post.guestName}</span>
                <span className="text-[10px] text-brand-slate/40">{post.timestamp}</span>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Upload Modal (Simulated) */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-slate/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-brand-ivory/50">
              <h3 className="font-serif text-2xl text-brand-slate">Anı Bırak</h3>
              <button onClick={() => setIsUploadOpen(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-6 h-6" />
              </button>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <button className="flex flex-col items-center justify-center gap-3 p-6 bg-brand-ivory rounded-2xl border border-brand-slate/10 hover:bg-brand-gold/10 transition-colors group">
                  <Camera className="w-8 h-8 text-brand-slate/50 group-hover:text-brand-gold" />
                  <span className="font-medium text-sm">Kamera</span>
                </button>
                <button className="flex flex-col items-center justify-center gap-3 p-6 bg-brand-ivory rounded-2xl border border-brand-slate/10 hover:bg-brand-gold/10 transition-colors group">
                  <ImageIcon className="w-8 h-8 text-brand-slate/50 group-hover:text-brand-gold" />
                  <span className="font-medium text-sm">Galeri</span>
                </button>
              </div>
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200" />
                </div>
                <div className="relative flex justify-center text-sm">
                  <span className="px-2 bg-white text-gray-400">veya sadece mesaj</span>
                </div>
              </div>

              <div>
                <textarea 
                  rows={3} 
                  placeholder="Çifte güzel bir not bırakın..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-gold/50 resize-none"
                />
              </div>
              
              <div>
                 <input 
                  type="text" 
                  placeholder="Adınız Soyadınız"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-gold/50"
                />
              </div>

              <button 
                onClick={() => setIsUploadOpen(false)}
                className="w-full py-4 bg-brand-slate hover:bg-brand-slate-light text-white rounded-xl font-medium transition-colors shadow-md flex items-center justify-center gap-2"
              >
                Paylaş <Heart className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

