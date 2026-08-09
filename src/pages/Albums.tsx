import { useState, useEffect } from 'react';
import { Camera, Video, Lock } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Invitation {
  id: number;
  slug: string;
  brideName: string;
  groomName: string;
  location: string;
  photoCount: number;
  videoCount: number;
}

export function Albums() {
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    fetch('/api/invitations')
      .then(res => res.json())
      .then(data => {
        setInvitations(data);
        setLoading(false);
      })
      .catch(err => {
        console.error(err);
        setLoading(false);
      });
  }, []);

  const handleLogin = async () => {
    if (!pin) {
      setErrorMsg('Lütfen PIN giriniz');
      return;
    }
    
    try {
      const response = await fetch('/api/invitations/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: selectedSlug, pin })
      });
      
      const data = await response.json();
      if (data.success) {
        // PIN doğrulandı, anı duvarına yönlendir
        // Gerçek uygulamada burada bir token kaydedilip MemoryWall'da kontrol edilmeli
        navigate(`/ani-duvari/${selectedSlug}?pin=${pin}`);
      } else {
        setErrorMsg('Hatalı PIN kodu');
      }
    } catch (err) {
      setErrorMsg('Giriş yapılırken bir hata oluştu');
    }
  };

  return (
    <div className="min-h-screen bg-brand-ivory pt-32 pb-24">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 rounded-full bg-brand-gold/10 flex items-center justify-center">
              <Lock className="w-8 h-8 text-brand-gold" />
            </div>
          </div>
          <h1 className="text-4xl md:text-5xl font-serif text-brand-slate mb-4">
            Düğün Albümüne Giriş
          </h1>
          <p className="text-brand-slate/70 font-light leading-relaxed max-w-xl mx-auto">
            Kendi düğününüzü seçin; size verilen PIN ile fotoğraf, video, ses ve anı notlarının toplandığı özel albüme girin.
          </p>
        </div>

        {loading ? (
          <div className="text-center text-brand-slate/50">Yükleniyor...</div>
        ) : (
          <div className="space-y-6">
            {invitations.map((inv) => (
              <div key={inv.slug} className="bg-white rounded-3xl p-6 md:p-8 shadow-sm border border-brand-slate/5 relative overflow-hidden transition-all hover:shadow-md">
                {selectedSlug === inv.slug ? (
                  <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div>
                      <h3 className="text-2xl font-serif text-brand-gold mb-2">{inv.brideName} & {inv.groomName}</h3>
                      <p className="text-brand-slate/50 text-sm">{inv.location}</p>
                    </div>
                    
                    <div className="flex w-full md:w-auto items-center gap-3">
                      <div className="flex-1 md:w-48">
                        <input
                          type="password"
                          placeholder="PIN kodunu girin"
                          className="w-full bg-brand-ivory border-brand-slate/10 rounded-xl px-4 py-3 text-brand-slate focus:border-brand-gold focus:ring-brand-gold"
                          value={pin}
                          onChange={(e) => setPin(e.target.value)}
                        />
                      </div>
                      <button 
                        onClick={handleLogin}
                        className="bg-brand-slate hover:bg-brand-slate-light text-white px-6 py-3 rounded-xl font-medium transition-colors whitespace-nowrap"
                      >
                        Giriş Yap
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div>
                      <h3 className="text-3xl font-serif text-brand-gold mb-4">{inv.brideName} & {inv.groomName}</h3>
                      
                      <div className="flex flex-wrap items-center gap-4 mb-4">
                        <div className="flex items-center gap-2 bg-white border border-brand-slate/10 rounded-full px-4 py-2">
                          <Camera className="w-4 h-4 text-brand-slate/40" />
                          <span className="text-brand-slate text-sm"><strong className="text-brand-gold text-lg">{inv.photoCount}</strong> fotoğraf</span>
                        </div>
                        <div className="flex items-center gap-2 bg-white border border-brand-slate/10 rounded-full px-4 py-2">
                          <Video className="w-4 h-4 text-brand-slate/40" />
                          <span className="text-brand-slate text-sm"><strong className="text-brand-gold text-lg">{inv.videoCount}</strong> video toplandı</span>
                        </div>
                      </div>
                      
                      <p className="text-brand-slate/50 text-sm flex items-center gap-2">
                        {inv.location}
                      </p>
                    </div>
                    
                    <button 
                      onClick={() => {
                        setSelectedSlug(inv.slug);
                        setPin('');
                        setErrorMsg('');
                      }}
                      className="bg-[#2D2D2D] hover:bg-black text-white px-8 py-3 rounded-full font-medium transition-colors md:self-center"
                    >
                      PIN ile giriş
                    </button>
                  </div>
                )}
                
                {selectedSlug === inv.slug && errorMsg && (
                  <p className="text-red-500 text-sm mt-4 text-right">{errorMsg}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
