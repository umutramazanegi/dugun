import { useState } from "react";
import { Camera, Image as ImageIcon, MessageSquare, X, Heart } from "lucide-react";
import { memoryWallPosts } from "../data/mockData";

export function MemoryWall() {
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  
  // Real implementation would use WebSocket/Supabase Realtime subscriptions here.
  
  return (
    <div className="min-h-screen bg-brand-ivory p-4 sm:p-8">
      
      {/* Header */}
      <div className="max-w-7xl mx-auto flex items-center justify-between mb-8">
        <div>
          <h1 className="font-serif text-3xl md:text-4xl text-brand-slate">Canlı Anı Duvarı</h1>
          <p className="text-brand-slate/60 font-light">Ayşe & Mert Düğün Töreni</p>
        </div>
        <button 
          onClick={() => setIsUploadOpen(true)}
          className="bg-brand-slate text-white px-6 py-3 rounded-full font-medium hover:bg-brand-slate-light transition-colors shadow-md flex items-center gap-2"
        >
          <Camera className="w-5 h-5" />
          <span className="hidden sm:inline">Anı Bırak</span>
        </button>
      </div>

      {/* Wall Masonry Grid */}
      <div className="max-w-7xl mx-auto columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6">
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
