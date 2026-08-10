import { useLocation } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { useState, useEffect } from "react";
import { templates, pricingPackages } from "../data/mockData";
import { formatWhatsAppNumber } from "../lib/utils";

export function Order() {
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const selectedTemplateId = searchParams.get('sablon');
  
  const [selectedPackageId, setSelectedPackageId] = useState(searchParams.get('paket') || 'tam-paket');
  const [whatsappNumber, setWhatsappNumber] = useState('');

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.whatsappNumber) {
          setWhatsappNumber(data.whatsappNumber);
        }
      })
      .catch(err => console.error(err));
  }, []);

  const selectedTemplate = templates.find(t => t.id === selectedTemplateId) || templates[0];
  const selectedPackage = pricingPackages.find(p => p.id === selectedPackageId) || pricingPackages[2];

  const handleWhatsAppOrder = () => {
    const rawText = `Merhaba Polimersoft Düğün! Sipariş vermek istiyorum.\n\n📦 Paket: ${selectedPackage.name}\n🎨 Şablon: ${selectedTemplate.name}\n🔗 dugun.polimersoft.com üzerinden geliyorum.`;
    const targetPhone = formatWhatsAppNumber(whatsappNumber || '905435073342');
    const url = `https://wa.me/${targetPhone}?text=${encodeURIComponent(rawText)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="min-h-screen bg-brand-ivory pt-12 pb-24">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="text-center mb-12">
          <h1 className="text-4xl font-serif text-brand-slate mb-4">Siparişi Tamamlayın</h1>
          <p className="text-brand-slate/60 font-light">
            Seçimleriniz hazır. Paketinizi seçip WhatsApp üzerinden iletişime geçerek süreci başlatabilirsiniz.
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl overflow-hidden border border-brand-gold/10">
          <div className="flex flex-col md:flex-row">
            
            {/* Visual Summary */}
            <div className="md:w-2/5 relative min-h-[300px]">
              {selectedTemplate.videoUrl ? (
                <video 
                  src={selectedTemplate.videoUrl}
                  autoPlay loop muted playsInline
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <img 
                  src={selectedTemplate.imgUrl || undefined} 
                  alt={selectedTemplate.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-brand-slate/90 via-brand-slate/40 to-transparent flex flex-col justify-end p-8">
                <span className="text-white/80 text-sm font-medium tracking-wider uppercase mb-1">Seçili Şablon</span>
                <h3 className="text-2xl font-serif text-white">{selectedTemplate.name}</h3>
              </div>
            </div>

            {/* Order Details */}
            <div className="md:w-3/5 p-8 md:p-12">
              <div className="mb-8">
                <span className="text-brand-slate/50 text-sm font-bold uppercase tracking-wider mb-4 block">Paket Seçimi</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                  {pricingPackages.map(pkg => (
                    <button
                      key={pkg.id}
                      onClick={() => setSelectedPackageId(pkg.id)}
                      className={`p-4 rounded-xl text-left transition-all border ${
                        selectedPackageId === pkg.id 
                          ? 'border-brand-gold bg-brand-gold/5 shadow-md ring-1 ring-brand-gold' 
                          : 'border-brand-slate/10 hover:border-brand-gold/30 hover:bg-gray-50'
                      }`}
                    >
                      <h4 className="font-serif text-brand-slate text-sm font-bold mb-1">{pkg.name}</h4>
                      <p className="text-xs text-brand-slate/60 mb-2">{pkg.description}</p>
                      <div className="text-brand-slate font-bold">{pkg.price}</div>
                    </button>
                  ))}
                </div>

                <div className="border-b border-brand-slate/10 pb-4">
                  <h2 className="text-2xl font-serif text-brand-slate mb-2">Paket İçeriği: {selectedPackage.name}</h2>
                </div>
              </div>

              <ul className="space-y-4 mb-10 min-h-[160px]">
                {selectedPackage.features.map((feature, idx) => (
                  <li key={idx} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-brand-sage shrink-0" />
                    <span className="text-brand-slate/80 font-light">{feature}</span>
                  </li>
                ))}
              </ul>

              <button 
                onClick={handleWhatsAppOrder}
                className="w-full py-4 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl font-medium transition-colors shadow-lg shadow-green-500/20 flex items-center justify-center gap-2"
              >
                WhatsApp ile Sipariş Ver <ArrowRight className="w-5 h-5" />
              </button>
              <p className="text-center text-xs text-brand-slate/40 mt-4 font-light">
                Butona tıkladığınızda otomatik bir mesaj taslağı oluşacaktır.
              </p>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}
