import { useState } from "react";
import { Link } from "react-router-dom";
import { templates } from "../data/mockData";
import { handCardModels, HandCardModel } from "../data/handCardModels";
import { HandCardRenderer } from "../components/HandCardRenderer";
import { HandCardPrintModal } from "../components/HandCardPrintModal";
import { Eye, CheckCircle, Sparkles, QrCode, Layers, Check } from "lucide-react";

export function Templates() {
  const [mainTab, setMainTab] = useState<'digital' | 'cards'>('digital');
  const [selectedCategory, setSelectedCategory] = useState<string>('Tümü');
  
  // Hand card modal state
  const [previewCardModel, setPreviewCardModel] = useState<HandCardModel | null>(null);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  const categories = ['Tümü', ...new Set(templates.map(t => t.category))];
  
  const filteredTemplates = selectedCategory === 'Tümü' 
    ? templates 
    : templates.filter(t => t.category === selectedCategory);

  return (
    <div className="min-h-screen bg-brand-ivory pt-8 pb-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* TOP TAB NAVIGATION BAR */}
        <div className="max-w-2xl mx-auto mb-10 p-1.5 bg-white/80 backdrop-blur-md rounded-2xl border border-brand-gold/30 shadow-sm grid grid-cols-2 gap-2">
          <button
            onClick={() => setMainTab('digital')}
            className={`py-3 px-6 rounded-xl font-medium text-sm sm:text-base transition-all flex items-center justify-center gap-2 ${
              mainTab === 'digital'
                ? 'bg-brand-slate text-white shadow-md font-semibold'
                : 'text-brand-slate/70 hover:text-brand-slate hover:bg-gray-50'
            }`}
          >
            <Layers className="w-4 h-4 text-brand-gold" />
            <span>Dijital Davetiyeler</span>
          </button>

          <button
            onClick={() => setMainTab('cards')}
            className={`py-3 px-6 rounded-xl font-medium text-sm sm:text-base transition-all flex items-center justify-center gap-2 ${
              mainTab === 'cards'
                ? 'bg-brand-gold text-white shadow-md font-semibold'
                : 'text-brand-slate/70 hover:text-brand-slate hover:bg-gray-50'
            }`}
          >
            <QrCode className="w-4 h-4" />
            <span>El Kartları</span>
          </button>
        </div>

        {/* TAB 1: DİJİTAL DAVETİYELER */}
        {mainTab === 'digital' && (
          <div>
            <div className="text-center mb-12">
              <span className="text-xs font-bold text-brand-gold tracking-[0.2em] uppercase block mb-1">
                DİJİTAL TASARIMLAR
              </span>
              <h1 className="text-3xl md:text-5xl font-serif text-brand-slate mb-3">Davetiye Şablonları</h1>
              <p className="text-brand-slate/60 font-light max-w-2xl mx-auto text-sm sm:text-base">
                Tarzınıza en uygun tasarımı seçin. Seçtiğiniz şablon, anı duvarı ve masa kartlarınızla bir bütün olarak tasarlanır.
              </p>
            </div>

            {/* Categories Filter */}
            <div className="flex flex-wrap justify-center gap-2 mb-10">
              {categories.map(category => (
                <button
                  key={category}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-5 py-2 rounded-full text-xs sm:text-sm font-medium transition-all ${
                    selectedCategory === category
                      ? 'bg-brand-slate text-white shadow-md'
                      : 'bg-white text-brand-slate/70 hover:bg-gray-50 border border-brand-slate/10'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            {/* Templates Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {filteredTemplates.map(template => (
                <div key={template.id} className="group bg-white rounded-3xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 border border-brand-slate/10 flex flex-col justify-between">
                  <div>
                    <div className="relative aspect-[4/5] overflow-hidden bg-gray-100">
                      <img 
                        src={template.imgUrl} 
                        alt={template.name}
                        className="w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-700 ease-out"
                      />
                      {/* Category Badge */}
                      <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-md px-3 py-1 rounded-full text-[11px] font-semibold text-brand-slate shadow-sm">
                        {template.category}
                      </div>

                      {/* Desktop Hover Quick Action Overlay */}
                      <div className="absolute inset-0 bg-brand-slate/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col items-center justify-center gap-3 p-4 backdrop-blur-sm">
                        <Link 
                          to={`/davetiye/${template.id}`} 
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-white text-brand-slate hover:bg-brand-gold hover:text-white font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <Eye className="w-4 h-4" /> Ön İzleme Yap
                        </Link>
                        <Link 
                          to={`/siparis?sablon=${template.id}`} 
                          className="w-full max-w-[180px] py-2.5 px-4 rounded-full bg-brand-gold text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" /> Şablonu Seç
                        </Link>
                      </div>
                    </div>

                    <div className="p-5 text-center">
                      <h3 className="font-serif text-xl text-brand-slate mb-1">{template.name}</h3>
                      <span className="text-xs uppercase tracking-wider text-brand-slate/50 font-semibold">{template.category}</span>
                    </div>
                  </div>

                  {/* Mobile-Friendly Visible Action Buttons */}
                  <div className="p-4 pt-0 grid grid-cols-2 gap-2 border-t border-brand-slate/5 bg-gray-50/50">
                    <Link 
                      to={`/davetiye/${template.id}`} 
                      className="py-2.5 px-3 rounded-xl bg-white hover:bg-brand-gold hover:text-white text-brand-slate border border-brand-slate/15 font-medium text-xs uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <Eye className="w-3.5 h-3.5 text-brand-gold group-hover:text-white" /> Ön İzle
                    </Link>
                    <Link 
                      to={`/siparis?sablon=${template.id}`} 
                      className="py-2.5 px-3 rounded-xl bg-brand-gold text-white hover:bg-brand-gold-light font-medium text-xs uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <CheckCircle className="w-3.5 h-3.5" /> Seç
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 2: EL KARTLARI */}
        {mainTab === 'cards' && (
          <div>
            <div className="text-center mb-12">
              <span className="text-xs font-bold text-brand-gold tracking-[0.25em] uppercase block mb-1">
                EL KARTLARI
              </span>
              <h1 className="text-3xl md:text-5xl font-serif text-brand-slate mb-3">QR El Kartı Modelleri</h1>
              <p className="text-brand-slate/60 font-light max-w-2xl mx-auto text-sm sm:text-base">
                Modele dokunun — boyut, fiyat ve detayları inceleyin. Tam pakette 50 adet dahil. Liste fiyatları geçerlidir.
              </p>
              
              <div className="mt-4 inline-flex items-center gap-2 bg-brand-gold/10 text-brand-gold border border-brand-gold/30 px-4 py-1.5 rounded-full text-xs font-medium">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tam pakette <strong>1–50 QR kart</strong> aynı kampanya fiyatında.</span>
              </div>
            </div>

            {/* Hand Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
              {handCardModels.map((card) => (
                <div 
                  key={card.id} 
                  className="bg-white rounded-3xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 border border-brand-slate/10 flex flex-col justify-between group"
                >
                  <div className="p-4 bg-gray-50/80 border-b border-gray-100 relative">
                    
                    {/* Badges */}
                    <div className="absolute top-6 left-6 z-20 flex flex-col gap-1">
                      {card.badge && (
                        <span className="bg-rose-500 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-xs">
                          {card.badge}
                        </span>
                      )}
                      <span className="bg-brand-slate text-white text-[10px] font-bold tracking-wider px-2.5 py-0.5 rounded-full shadow-xs">
                        1-50 Kampanya
                      </span>
                    </div>

                    {/* Live Render Preview */}
                    <div className="w-full aspect-[1/1] overflow-hidden rounded-2xl flex items-center justify-center p-2 transform group-hover:scale-[1.02] transition-transform duration-500">
                      <HandCardRenderer
                        model={card}
                        brideName="GİZEM"
                        groomName="KAAN"
                        qrUrl={`${window.location.origin}/ani-duvari/umut-ayse`}
                        className="w-full max-w-[280px]"
                      />
                    </div>
                  </div>

                  {/* Details */}
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-serif text-xl font-semibold text-brand-slate">{card.name}</h3>
                      <span className="text-[11px] font-bold text-brand-gold uppercase tracking-wider">{card.category}</span>
                    </div>

                    <p className="text-xs text-brand-slate/60 font-light mb-4 line-clamp-2">
                      {card.description}
                    </p>

                    {/* Sizes and Prices */}
                    <div className="bg-brand-ivory/50 rounded-2xl p-3 border border-brand-slate/5 space-y-1.5 text-xs mb-4">
                      {card.sizes.map((s, idx) => (
                        <div key={idx} className="flex items-center justify-between font-medium">
                          <span className="text-brand-slate/70">{s.size}</span>
                          <span className="text-brand-slate font-bold">{s.price} TL <span className="text-[10px] font-normal text-gray-400">/ad.</span></span>
                        </div>
                      ))}
                    </div>

                    {/* Action Button */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setPreviewCardModel(card)}
                        className="py-2.5 px-3 rounded-xl bg-white hover:bg-brand-slate hover:text-white text-brand-slate border border-brand-slate/20 font-medium text-xs uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5 text-brand-gold" /> Detay
                      </button>

                      <Link
                        to={`/siparis?elKarti=${card.id}`}
                        className="py-2.5 px-3 rounded-xl bg-brand-gold hover:bg-brand-gold-light text-white font-medium text-xs uppercase tracking-wider text-center transition-all flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5" /> Seç & Sipariş
                      </Link>
                    </div>

                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>

      {/* DETAY MODAL FOR CUSTOMERS */}
      {previewCardModel && (
        <div className="fixed inset-0 z-[100] bg-brand-slate/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 relative shadow-2xl border border-brand-gold/30">
            
            <button
              onClick={() => setPreviewCardModel(null)}
              className="absolute top-4 right-4 p-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-full transition-colors text-lg font-bold"
            >
              &times;
            </button>

            <div className="text-center mb-6">
              <span className="text-xs font-bold text-brand-gold uppercase tracking-widest block mb-1">
                EL KART BAKIŞI
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl text-brand-slate">{previewCardModel.name}</h2>
              <p className="text-xs text-brand-slate/60 mt-1">{previewCardModel.description}</p>
            </div>

            <div className="flex justify-center mb-6">
              <HandCardRenderer
                model={previewCardModel}
                brideName="GİZEM"
                groomName="KAAN"
                qrUrl={`${window.location.origin}/ani-duvari/umut-ayse`}
                className="w-full max-w-sm shadow-xl"
              />
            </div>

            <div className="bg-brand-ivory p-4 rounded-2xl border border-brand-slate/10 space-y-2 text-xs mb-6">
              <div className="font-bold text-brand-slate">Paket & Baskı Bilgileri:</div>
              <ul className="list-disc list-inside space-y-1 text-brand-slate/80 font-light">
                <li>Tam paket siparişlerinde <strong>50 adet fiziksel QR el kartı</strong> hediyemizdir.</li>
                <li>Dilerseniz ekstra adet veya farklı boyutlarda (10x10 cm, 12x12 cm) ürettirebilirsiniz.</li>
                <li>Kartların üzerindeki QR kod misafirlerinizi doğrudan size özel Canlı Anı Duvarına yönlendirir.</li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setPreviewCardModel(null)}
                className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-700 font-medium text-xs uppercase"
              >
                Kapat
              </button>
              <Link
                to={`/siparis?elKarti=${previewCardModel.id}`}
                className="px-6 py-2.5 rounded-xl bg-brand-gold text-white font-medium text-xs uppercase shadow-md hover:bg-brand-gold-light"
              >
                Bu Kartı Seç
              </Link>
            </div>

          </div>
        </div>
      )}

      {/* PRINT MODAL */}
      <HandCardPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        brideName="GİZEM"
        groomName="KAAN"
        slug="umut-ayse"
      />

    </div>
  );
}
