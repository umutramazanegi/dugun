import { useState, useEffect, useRef, type ChangeEvent } from "react";
import { useParams, Link } from "react-router-dom";
import { Camera, Image as ImageIcon, X, Heart, ArrowLeft, Sparkles, FolderUp, CheckCircle, ExternalLink, RefreshCw, Trash2, Plus } from "lucide-react";
import { defaultWeddingConfigs } from "../data/weddingConfigs";
import { formatMediaUrl } from "../lib/utils";

interface PostItem {
  id: number | string;
  guestName: string;
  type: string;
  content: string;
  timestamp: string;
}

export function MemoryWall() {
  const { slug } = useParams<{ slug: string }>();
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [coupleName, setCoupleName] = useState<string>("");
  const [posts, setPosts] = useState<PostItem[]>([]);
  
  // Upload form state
  const [guestName, setGuestName] = useState("");
  const [note, setNote] = useState("");
  const [filePreviews, setFilePreviews] = useState<string[]>([]);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successToast, setSuccessToast] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [driveFolderUrl, setDriveFolderUrl] = useState<string>(
    "https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link"
  );

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const currentSlug = slug || 'umut-ayse';
  const invitationLink = `/davet/${currentSlug}`;

  // Fetch wedding info & posts from DB
  const loadPostsAndConfig = () => {
    // 1. Get couple name & drive URL
    const baseConfig = defaultWeddingConfigs[currentSlug];
    if (baseConfig) {
      setCoupleName(`${baseConfig.brideName} & ${baseConfig.groomName}`);
    }

    fetch(`/api/invitations/${currentSlug}`)
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        if (data) {
          if (data.brideName && data.groomName) {
            setCoupleName(`${data.brideName} & ${data.groomName}`);
          }
          if (data.driveFolderUrl) {
            setDriveFolderUrl(data.driveFolderUrl);
          }
        }
      })
      .catch(() => {});

    // 2. Fetch gallery posts from DB
    fetch(`/api/posts/${currentSlug}`)
      .then(res => res.ok ? res.json() : [])
      .then((dbPosts: PostItem[]) => {
        if (Array.isArray(dbPosts)) {
          setPosts(dbPosts);
        } else {
          setPosts([]);
        }
      })
      .catch(() => {
        setPosts([]);
      });
  };

  useEffect(() => {
    loadPostsAndConfig();
  }, [currentSlug]);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setSelectedFiles(prev => [...prev, ...files]);
    
    // Videolarda veya büyük dosyalarda tarayıcının donmasını engellemek için URL.createObjectURL kullanılır
    const urls = files.map(file => URL.createObjectURL(file));
    setFilePreviews(prev => [...prev, ...urls]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles(prev => prev.filter((_, i) => i !== index));
    setFilePreviews(prev => prev.filter((_, i) => i !== index));
  };

  const handleSharePost = async () => {
    if (!guestName.trim()) {
      alert("Lütfen adınızı ve soyadınızı giriniz.");
      return;
    }

    if (filePreviews.length === 0 && !note.trim()) {
      alert("Lütfen bir fotoğraf seçin veya bir not yazın.");
      return;
    }

    setIsSubmitting(true);

    try {
      const postType = selectedFiles.length > 0 
        ? (selectedFiles[0].type.startsWith('video') ? 'video' : 'image') 
        : (filePreviews.length > 0 ? 'image' : 'text');

      let response;
      if (selectedFiles.length > 0) {
        const formData = new FormData();
        selectedFiles.forEach(file => formData.append('files', file));
        formData.append('guestName', guestName.trim());
        formData.append('type', postType);
        formData.append('note', note.trim());
        formData.append('weddingSlug', currentSlug);

        response = await fetch('/api/posts/upload', {
          method: 'POST',
          body: formData
        });
      } else {
        response = await fetch('/api/posts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            guestName: guestName.trim(),
            type: postType,
            content: note.trim(), // only text since file is handled above
            note: note.trim(),
            weddingSlug: currentSlug
          })
        });
      }

      const data = await response.json();

      if (response.ok && data.success) {
        // Reset form
        setGuestName("");
        setNote("");
        setFilePreviews([]);
        setSelectedFiles([]);
        setIsUploadOpen(false);

        if (data.driveFolderUrl) {
          setDriveFolderUrl(data.driveFolderUrl);
        }

        // Re-fetch posts from DB so state is always 100% in sync with database
        loadPostsAndConfig();

        // Show success toast
        setSuccessToast("Anınız başarıyla paylaşıldı ve kaydedildi! ✨");
        setTimeout(() => setSuccessToast(null), 7000);
      } else {
        alert(data.error || "Paylaşım yapılamadı, lütfen tekrar deneyin.");
      }
    } catch (err: any) {
      console.error("Post share error:", err);
      alert(`Anı kaydedilirken bir hata oluştu: ${err.message || "Lütfen tekrar deneyin."}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteConfirmId) return;
    setIsDeleting(true);
    try {
      const response = await fetch(`/api/posts/${deleteConfirmId}`, { method: 'DELETE' });
      if (response.ok) {
        setPosts(prev => prev.filter(p => String(p.id) !== String(deleteConfirmId)));
        setSuccessToast("Anı kalıcı olarak silindi.");
        setTimeout(() => setSuccessToast(null), 4000);
      } else {
        const errData = await response.json().catch(() => null);
        alert('Silme sırasında hata oluştu: ' + (errData?.error || 'Bilinmeyen hata'));
      }
    } catch (err: any) {
      alert('Silme işlemi gerçekleştirilemedi: ' + (err.message || 'Hata'));
    } finally {
      setIsDeleting(false);
      setDeleteConfirmId(null);
    }
  };

  const handleDeletePost = (id: number | string) => {
    setDeleteConfirmId(id);
  };

  return (
    <div className="min-h-screen bg-brand-ivory pb-12 relative">
      
      {/* Top Navigation Bar */}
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

      {/* Success Notification Toast */}
      {successToast && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-lg w-[92%] bg-emerald-900 text-white p-4 rounded-2xl shadow-2xl border border-emerald-400/30 flex items-center justify-between gap-3 animate-in fade-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6 text-emerald-400 shrink-0" />
            <div className="text-xs sm:text-sm font-medium">
              {successToast}
            </div>
          </div>
          <button 
            onClick={() => setSuccessToast(null)}
            className="text-white/70 hover:text-white p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Container */}
      <div className="p-4 sm:p-8 max-w-7xl mx-auto space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/90 backdrop-blur-sm p-6 sm:p-7 rounded-3xl border border-brand-gold/20 shadow-sm">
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
              <p className="text-xs sm:text-sm text-brand-slate/70 font-light mt-0.5">
                Misafirlerimizin bu özel günümüzde çektikleri fotoğraflar ve dilek notları.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button 
              onClick={() => setIsUploadOpen(true)}
              className="bg-brand-gold hover:bg-brand-gold-light text-white px-5 py-2.5 rounded-full font-semibold transition-all shadow-md flex items-center gap-2 text-xs sm:text-sm"
            >
              <Camera className="w-4 h-4 text-white" />
              <span>Fotoğraf / Anı Bırak</span>
            </button>
          </div>
        </div>

        {/* Wall Masonry Grid */}
        <div className="columns-1 sm:columns-2 md:columns-3 lg:columns-4 gap-6 space-y-6">
          {posts.map((post) => (
            <div 
              key={post.id} 
              className="break-inside-avoid relative bg-white p-4 pb-5 rounded-2xl shadow-xl border border-gray-100/80 transform transition-transform hover:-translate-y-1 hover:shadow-2xl"
            >
              {/* Polaroid Pin */}
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-4 h-4 rounded-full bg-rose-400 shadow-md border border-white z-10" />
              
              {post.type === 'video' || (post.content && post.content.startsWith('data:video')) ? (
                <div className="bg-black mb-3 overflow-hidden rounded-xl">
                  <video src={formatMediaUrl(post.content)} controls className="w-full h-auto max-h-[380px]" />
                </div>
              ) : post.type === 'image' || (post.content && post.content.startsWith('data:image')) || (post.content && post.content.match(/^(\/uploads|http)/)) ? (
                <div className="bg-gray-100 mb-3 overflow-hidden rounded-xl border border-gray-100">
                  <img 
                    src={formatMediaUrl(post.content)} 
                    alt="Anı Fotoğrafı" 
                    className="w-full h-auto max-h-[380px] object-cover hover:scale-105 transition-transform duration-300" 
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="bg-brand-ivory/80 p-6 mb-3 rounded-xl border border-brand-gold/15 flex items-center justify-center min-h-[140px]">
                  <p className="font-serif text-lg text-center text-brand-slate leading-relaxed italic">
                    "{post.content}"
                  </p>
                </div>
              )}
              
              <div className="flex justify-between items-center px-1 pt-1 border-t border-gray-100">
                <span className="font-semibold text-xs text-brand-slate">{post.guestName || 'Misafir'}</span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] text-brand-slate/50 font-medium">{post.timestamp || 'Yeni'}</span>
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeletePost(post.id);
                    }}
                    className="p-1 text-gray-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition-colors" 
                    title="Kalıcı Sil"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

      </div>

      {/* Hidden File Inputs */}
      <input 
        ref={cameraInputRef}
        type="file"
        accept="image/*,video/*"
        capture="environment"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      <input 
        ref={galleryInputRef}
        type="file"
        accept="image/*,video/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Upload Modal */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-slate/70 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md max-h-[90vh] flex flex-col rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-brand-gold/20">
            
            <div className="p-5 border-b border-gray-100 flex justify-between items-center bg-brand-ivory/60 shrink-0">
              <div>
                <h3 className="font-serif text-2xl text-brand-slate">Anı & Fotoğraf Paylaş</h3>
                <p className="text-xs text-brand-slate/60 mt-0.5">Çifte bu mutlu günden bir hatıra bırakın</p>
              </div>
              <button 
                onClick={() => {
                  setIsUploadOpen(false);
                  setFilePreviews([]);
                  setSelectedFiles([]);
                }} 
                className="text-gray-400 hover:text-gray-600 p-1.5 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-5 overflow-y-auto">
              
              {/* Photo Previews if Selected */}
              {filePreviews.length > 0 ? (
                <div className="grid grid-cols-2 gap-2 mb-4">
                  {filePreviews.map((preview, index) => (
                    <div key={index} className="relative rounded-xl overflow-hidden bg-gray-900 border border-gray-200 aspect-square flex items-center justify-center">
                      {selectedFiles[index]?.type.startsWith('video') ? (
                        <video src={preview} controls className="h-full w-full object-cover" />
                      ) : (
                        <img src={preview} alt="Seçilen Fotoğraf" className="h-full w-full object-cover" />
                      )}
                      
                      <button
                        onClick={() => removeFile(index)}
                        className="absolute top-2 right-2 bg-red-600 hover:bg-red-700 text-white p-1.5 rounded-full shadow-lg transition-colors z-10"
                        title="Fotoğrafı Kaldır"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                  
                  {/* Add more button */}
                  {filePreviews.length > 0 && (
                     <button 
                       type="button"
                       onClick={() => galleryInputRef.current?.click()}
                       className="relative rounded-xl overflow-hidden bg-brand-ivory border-2 border-dashed border-brand-gold/30 hover:border-brand-gold hover:bg-brand-gold/10 aspect-square flex flex-col items-center justify-center gap-1 transition-colors"
                     >
                       <Plus className="w-6 h-6 text-brand-gold" />
                       <span className="text-[10px] font-semibold text-brand-slate">Daha Fazla</span>
                     </button>
                  )}
                </div>
              ) : (
                /* Camera & Gallery Action Buttons */
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2.5 p-5 bg-brand-ivory rounded-2xl border border-brand-gold/30 hover:border-brand-gold hover:bg-brand-gold/10 transition-all group shadow-2xs"
                  >
                    <div className="p-3 bg-white rounded-xl shadow-xs text-brand-gold group-hover:scale-110 transition-transform">
                      <Camera className="w-6 h-6" />
                    </div>
                    <span className="font-semibold text-xs text-brand-slate">Kamera ile Çek</span>
                  </button>

                  <button 
                    type="button"
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex flex-col items-center justify-center gap-2.5 p-5 bg-brand-ivory rounded-2xl border border-brand-gold/30 hover:border-brand-gold hover:bg-brand-gold/10 transition-all group shadow-2xs"
                  >
                    <div className="p-3 bg-white rounded-xl shadow-xs text-brand-gold group-hover:scale-110 transition-transform">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                    <span className="font-semibold text-xs text-brand-slate">Galeriden Seç</span>
                  </button>
                </div>
              )}

              {/* Guest Name Input */}
              <div>
                <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1.5">
                  Adınız ve Soyadınız <span className="text-red-500">*</span>
                </label>
                <input 
                  type="text" 
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Örn: Ahmet Yılmaz"
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/50 text-brand-slate"
                />
              </div>

              {/* Note / Message Textarea */}
              <div>
                <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1.5">
                  Tebrik / Sevgi Notunuz
                </label>
                <textarea 
                  rows={3} 
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Çifte dileklerinizi yazabilirsiniz..."
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-gold/50 resize-none text-brand-slate"
                />
              </div>

              {/* Submit Share Button */}
              <button 
                type="button"
                onClick={handleSharePost}
                disabled={isSubmitting}
                className="w-full py-3.5 bg-brand-gold hover:bg-brand-gold-light text-white rounded-2xl font-bold transition-all shadow-md flex items-center justify-center gap-2 text-sm disabled:opacity-60"
              >
                {isSubmitting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>Yükleniyor...</span>
                  </>
                ) : (
                  <>
                    <span>Paylaş</span>
                    <Heart className="w-4 h-4 fill-current" />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Silmek İstediğinize Emin Misiniz?</h3>
              <p className="text-sm text-gray-500">
                Seçtiğiniz bu anı kalıcı olarak silinecektir. Bu işlem geri alınamaz.
              </p>
            </div>
            
            <div className="flex border-t border-gray-100 bg-gray-50/50">
              <button 
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                disabled={isDeleting}
                className="flex-1 px-4 py-4 text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-colors border-r border-gray-100"
              >
                İptal
              </button>
              <button 
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex-1 px-4 py-4 text-sm font-bold text-rose-600 hover:bg-rose-50 transition-colors flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Siliniyor...
                  </>
                ) : (
                  'Sil'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
