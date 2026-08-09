import { useState, useEffect, type ChangeEvent } from "react";
import { HandCardModel, handCardModels as defaultModels } from "../data/handCardModels";
import { HandCardRenderer } from "./HandCardRenderer";
import { X, Printer, Download, LayoutGrid, Check, Sparkles, Copy, FileText, Upload, Link as LinkIcon, RotateCcw } from "lucide-react";

interface HandCardPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  brideName: string;
  groomName: string;
  slug: string;
  selectedModelId?: string;
}

export function HandCardPrintModal({
  isOpen,
  onClose,
  brideName,
  groomName,
  slug,
  selectedModelId = 'bahce-sage'
}: HandCardPrintModalProps) {
  const defaultQrUrl = typeof window !== 'undefined' 
    ? `${window.location.origin}/ani-duvari/${slug || 'umut-ayse'}`
    : `https://dugun.polimersoft.com/ani-duvari/${slug || 'umut-ayse'}`;

  const [models, setModels] = useState<HandCardModel[]>(defaultModels);
  const [modelId, setModelId] = useState<string>(selectedModelId || 'bahce-sage');
  const [cardSize, setCardSize] = useState<'10x10' | '12x12' | 'A6'>('10x10');
  const [layoutMode, setLayoutMode] = useState<'single' | 'a4_quad'>('single');
  const [customNote, setCustomNote] = useState<string>(
    "Çektiğiniz fotoğraf ve videoları aşağıdaki QR kodu okutarak bize gönderebilirsiniz."
  );
  
  // Editable QR Target URL state
  const [qrTargetUrl, setQrTargetUrl] = useState<string>(defaultQrUrl);

  // Update default QR URL when slug changes
  useEffect(() => {
    setQrTargetUrl(`${window.location.origin}/ani-duvari/${slug || 'umut-ayse'}`);
  }, [slug]);

  if (!isOpen) return null;

  const currentModel = models.find(m => m.id === modelId) || models[0];

  const handlePrint = () => {
    window.print();
  };

  // Custom Template Image Upload Handler
  const handleFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const imgDataUrl = event.target?.result as string;
      const newCustomModel: HandCardModel = {
        id: `custom-${Date.now()}`,
        name: `Yüklenen Şablon (${file.name.substring(0, 10)})`,
        category: 'Özel Tasarım',
        badge: 'Yüklenen',
        description: 'Bilgisayarınızdan yüklenen özel arka plan tasarımı.',
        sizes: [
          { size: '10 × 10 cm', price: 17 },
          { size: '12 × 12 cm', price: 22 }
        ],
        previewImg: imgDataUrl,
        theme: {
          bgClass: 'bg-white',
          textClass: 'text-brand-slate',
          accentClass: 'text-brand-gold',
          borderClass: 'border-brand-gold/40',
          fontFamily: 'font-serif',
          styleType: 'marble'
        }
      };

      setModels(prev => [newCustomModel, ...prev]);
      setModelId(newCustomModel.id);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-brand-slate/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      
      {/* Printable Area Target Class for CSS Print Styles */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-card-area, #printable-card-area * {
            visibility: visible !important;
          }
          #printable-card-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[92vh] overflow-hidden flex flex-col shadow-2xl border border-brand-gold/30 no-print">
        
        {/* Modal Header */}
        <div className="bg-brand-slate text-white px-6 py-4 flex items-center justify-between border-b border-brand-gold/20">
          <div className="flex items-center gap-2">
            <Printer className="w-5 h-5 text-brand-gold animate-pulse" />
            <div>
              <h2 className="font-serif text-lg font-semibold text-white">QR El Kartı Baskı & PDF Paneli</h2>
              <p className="text-xs text-brand-gold font-light">Müşteri: {brideName || 'Gelin'} & {groomName || 'Damat'} ({slug})</p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-2 text-white/70 hover:text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Controls Column */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* Model Selector */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-bold text-brand-slate uppercase tracking-wider">
                  1. El Kartı Tasarım Şablonu
                </label>

                {/* Upload Button */}
                <label className="cursor-pointer bg-brand-gold/10 hover:bg-brand-gold/20 text-brand-gold hover:text-brand-gold-dark px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors border border-brand-gold/20">
                  <Upload className="w-3 h-3" />
                  <span>Şablon / Arka Plan Yükle</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {models.map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setModelId(m.id)}
                    className={`p-2.5 rounded-xl text-left border transition-all text-xs flex items-center gap-2 ${
                      modelId === m.id
                        ? 'border-brand-gold bg-brand-gold/10 font-bold text-brand-slate shadow-2xs'
                        : 'border-gray-200 hover:border-brand-gold/40 text-gray-600 bg-gray-50'
                    }`}
                  >
                    <div className={`w-3.5 h-3.5 rounded-full ${m.theme.bgClass} border ${m.theme.borderClass} shrink-0`} />
                    <span className="truncate">{m.name}</span>
                    {modelId === m.id && <Check className="w-3.5 h-3.5 text-brand-gold ml-auto shrink-0" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Size & Layout Selector */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-brand-slate uppercase tracking-wider mb-2">
                  2. Kart Boyutu
                </label>
                <select
                  value={cardSize}
                  onChange={(e) => setCardSize(e.target.value as any)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-brand-slate focus:border-brand-gold focus:outline-none"
                >
                  <option value="10x10">10 × 10 cm (Kare Masa Kartı)</option>
                  <option value="12x12">12 × 12 cm (Büyük Masa Kartı)</option>
                  <option value="A6">A6 Boyut (10.5 × 14.8 cm)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-brand-slate uppercase tracking-wider mb-2">
                  3. Sayfa Baskı Dizilimi
                </label>
                <select
                  value={layoutMode}
                  onChange={(e) => setLayoutMode(e.target.value as any)}
                  className="w-full bg-gray-50 border border-gray-200 rounded-xl px-3 py-2 text-xs font-medium text-brand-slate focus:border-brand-gold focus:outline-none"
                >
                  <option value="single">Tekli Kart Önizleme</option>
                  <option value="a4_quad">A4 Sayfada 4 Adet Baskı</option>
                </select>
              </div>
            </div>

            {/* Custom Instruction Note */}
            <div>
              <label className="block text-xs font-bold text-brand-slate uppercase tracking-wider mb-1">
                4. Kart Üzeri Açıklama Metni
              </label>
              <textarea
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                rows={2}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3 text-xs text-brand-slate focus:border-brand-gold focus:outline-none"
              />
            </div>

            {/* Editable Target QR Link Input */}
            <div className="p-3.5 bg-brand-ivory/80 border border-brand-gold/30 rounded-2xl text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-brand-slate flex items-center gap-1.5">
                  <LinkIcon className="w-3.5 h-3.5 text-brand-gold" />
                  QR Kodunun Yönleneceği Hedef Link
                </span>
                <button
                  type="button"
                  onClick={() => setQrTargetUrl(defaultQrUrl)}
                  className="text-[10px] text-brand-gold font-semibold hover:underline flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" /> Sıfırla
                </button>
              </div>
              
              <input
                type="url"
                value={qrTargetUrl}
                onChange={(e) => setQrTargetUrl(e.target.value)}
                placeholder="https://dugun.polimersoft.com/ani-duvari/slug"
                className="w-full bg-white border border-brand-slate/20 rounded-xl px-3 py-2 text-xs font-mono text-brand-slate focus:border-brand-gold focus:outline-none shadow-2xs"
              />
              <p className="text-[10px] text-gray-500 italic">
                * Bu kutudaki link değiştikçe kart üzerindeki karekod anında yenilenir.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="pt-2 space-y-2">
              <button
                onClick={handlePrint}
                className="w-full bg-brand-gold hover:bg-brand-gold-light text-white font-semibold py-3.5 px-6 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 text-sm"
              >
                <Printer className="w-4 h-4" />
                <span>Baskı Al / PDF Olarak Kaydet</span>
              </button>

              <p className="text-[11px] text-gray-500 text-center font-light">
                * Açılan yazıcı penceresinde Hedef olarak <strong>"PDF olarak kaydet"</strong> seçerek yüksek kaliteli vektörel baskı dosyası alabilirsiniz.
              </p>
            </div>

          </div>

          {/* Live Preview Column */}
          <div className="lg:col-span-7 bg-gray-100 rounded-2xl p-6 border border-gray-200 flex flex-col items-center justify-center min-h-[420px]">
            <span className="text-xs font-bold text-brand-slate/60 uppercase tracking-widest mb-4 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-brand-gold" /> Canlı Baskı Önizlemesi ({cardSize} cm)
            </span>

            <div className="w-full max-w-sm flex items-center justify-center">
              <HandCardRenderer
                model={currentModel}
                brideName={brideName}
                groomName={groomName}
                qrUrl={qrTargetUrl}
                customNote={customNote}
                size={cardSize}
                className="w-full shadow-2xl"
              />
            </div>
          </div>

        </div>

      </div>

      {/* PRINT CONTAINER (visible only during browser print) */}
      <div id="printable-card-area" className="hidden print:block p-8 bg-white">
        {layoutMode === 'single' ? (
          <div className="flex justify-center items-center h-screen">
            <div className="w-[10cm] h-[10cm]">
              <HandCardRenderer
                model={currentModel}
                brideName={brideName}
                groomName={groomName}
                qrUrl={qrTargetUrl}
                customNote={customNote}
                size={cardSize}
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-8 w-full max-w-[21cm] mx-auto pt-4">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="w-[9.5cm] h-[9.5cm] mx-auto">
                <HandCardRenderer
                  model={currentModel}
                  brideName={brideName}
                  groomName={groomName}
                  qrUrl={qrTargetUrl}
                  customNote={customNote}
                  size={cardSize}
                />
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
}
