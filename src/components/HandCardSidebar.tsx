import { useState } from "react";
import { HandCardModel } from "../data/handCardModels";
import { HandCardRenderer } from "./HandCardRenderer";
import { X, ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { useCart } from "../context/CartContext";

interface HandCardSidebarProps {
  model: HandCardModel | null;
  onClose: () => void;
}

export function HandCardSidebar({ model, onClose }: HandCardSidebarProps) {
  const [selectedSize, setSelectedSize] = useState<string>("10 × 10 cm");
  const [selectedQuantity, setSelectedQuantity] = useState<number>(50);
  const [zoom, setZoom] = useState(100);
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  if (!model) return null;

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 10, 150));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 10, 50));
  const handleZoomReset = () => setZoom(100);

  const sizePrice = model.sizes.find(s => s.size === selectedSize)?.price || 17;

  // Calculate Price:
  // Campaign package is 2000 TL total.
  // The cart adds the Hand Card with its total price based on calculation:
  // Wait, looking at Image 2:
  // 1-10-50 quantities -> Tam paket (kampanya) 2000 TL. Kartlar 0 TL. Toplam: 2000 TL.
  // Since we don't have a global calculation in cart for bundle (let's keep it simple):
  // Let's just calculate total here to show the user.
  let additionalPrice = 0;
  if (selectedQuantity > 50) {
    additionalPrice = (selectedQuantity - 50) * sizePrice;
  }
  const totalDisplayPrice = 2000 + additionalPrice;

  const handleAddToCart = () => {
    // Add digital package
    addToCart({
      id: 'digital-paket',
      type: 'digital',
      name: 'Sadece Düğün (kartlı indirim)',
      price: 1500,
      quantity: 1,
      details: {
        'Özellik': 'Dijital davetiye, QR anı albümü ve geri sayım',
        'Zorunlu paket': 'Evet'
      }
    });

    // Add hand card
    addToCart({
      id: `print-${model.id}-${selectedSize}`,
      type: 'print',
      name: `El Kartı - ${model.name} - ${selectedSize}`,
      price: sizePrice, // unit price
      quantity: selectedQuantity,
      details: {
        'Baskı': 'Tek yüz el kartı baskısı',
        'Tasarım': 'İsim, tarih ve mekan uyarlaması'
      }
    });
    
    setAdded(true);
    setTimeout(() => {
      onClose();
    }, 1000);
  };

  return (
    <>
      <div className="fixed inset-0 bg-brand-slate/40 backdrop-blur-sm z-[90]" onClick={onClose} />
      
      <div className="fixed top-0 right-0 bottom-0 w-full sm:w-[480px] bg-[#FAF9F6] shadow-2xl z-[100] flex flex-col transform transition-transform overflow-hidden animate-in slide-in-from-right duration-300">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-brand-gold/20 bg-white">
          <h2 className="font-serif text-xl text-brand-slate">Baskı Detayı</h2>
          <button onClick={onClose} className="p-2 hover:bg-gray-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          
          {/* Live Preview */}
          <div className="mb-6 bg-white p-4 rounded-xl shadow-sm border border-brand-slate/10 overflow-hidden flex flex-col items-center">
            <div 
              className="transition-transform duration-300 transform-gpu"
              style={{ transform: `scale(${zoom / 100})` }}
            >
              <HandCardRenderer
                model={model}
                brideName="GİZEM"
                groomName="KAAN"
                qrUrl={`${window.location.origin}/ani-duvari/umut-ayse`}
                className="w-64"
              />
            </div>
          </div>
          
          {/* Zoom controls */}
          <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-2 mb-8 shadow-sm">
            <span className="text-xs text-gray-500">Yakınlaştırmak için kaydırın veya +/- kullanın</span>
            <div className="flex items-center gap-3">
              <button onClick={handleZoomOut} className="w-6 h-6 flex items-center justify-center bg-gray-100 rounded-full text-lg">-</button>
              <span className="text-xs font-medium w-8 text-center">{zoom}%</span>
              <button onClick={handleZoomIn} className="w-6 h-6 flex items-center justify-center bg-gray-100 rounded-full text-lg">+</button>
              <button onClick={handleZoomReset} className="text-[10px] text-brand-gold uppercase font-bold ml-2">Sıfırla</button>
            </div>
          </div>

          <div className="bg-white rounded-xl p-4 border border-brand-gold/20 mb-8 text-sm">
            <strong>Boyut:</strong> 10 x 10 cm / 12 x 12 cm - <strong>Kağıt:</strong> 350 gr mat kuşe / net QR baskı
          </div>

          <div className="mb-6 flex justify-between items-end">
            <div>
              <span className="text-[10px] font-bold text-brand-gold uppercase tracking-wider block mb-1">EL KARTI</span>
              <h3 className="font-serif text-2xl text-brand-slate">{model.name}</h3>
            </div>
            <div className="text-xl font-bold text-brand-slate">
              {sizePrice} TL <span className="text-sm font-normal text-gray-500">/ ad.</span>
            </div>
          </div>
          
          <p className="text-sm text-gray-600 font-light mb-8">{model.description}</p>

          {/* Size Selection */}
          <div className="mb-8">
            <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3 ml-1">BOYUT + ADET FİYATI</h4>
            <div className="grid grid-cols-2 gap-3">
              {model.sizes.map((s) => (
                <button
                  key={s.size}
                  onClick={() => setSelectedSize(s.size)}
                  className={`p-4 rounded-xl border text-center transition-all ${
                    selectedSize === s.size 
                      ? 'border-brand-gold bg-brand-gold/5 shadow-sm text-brand-slate'
                      : 'border-gray-200 hover:border-brand-gold/50 text-gray-500'
                  }`}
                >
                  <div className="font-bold text-sm mb-1">{s.size}</div>
                  <div className="text-xs font-bold text-brand-gold">
                    {s.price} TL <span className="text-gray-400 font-normal">/ ad.</span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity Selection */}
          <div className="mb-8 p-5 rounded-2xl border border-gray-200 bg-white">
            <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-3">KAÇ KART? (1 VE 10 DA SEÇİLEBİLİR)</h4>
            
            <div className="flex flex-wrap gap-2 mb-4">
              {[1, 10, 50, 75, 100, 150].map((num) => (
                <button
                  key={num}
                  onClick={() => setSelectedQuantity(num)}
                  className={`w-12 h-12 rounded-full border flex items-center justify-center font-bold transition-all ${
                    selectedQuantity === num
                      ? 'bg-[#2D3B32] text-white border-[#2D3B32]'
                      : 'border-gray-300 text-brand-slate hover:border-gray-400'
                  }`}
                >
                  {num}
                </button>
              ))}
            </div>
            
            <p className="text-[11px] text-gray-500 mb-4">
              1-10-50 aynı kampanya paket fiyatında. 50 üstü kart model fiyatına göre eklenir.
            </p>
            
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold text-gray-400 uppercase">ADET</span>
              <input 
                type="number" 
                value={selectedQuantity}
                onChange={(e) => setSelectedQuantity(Number(e.target.value) || 1)}
                className="flex-1 bg-brand-ivory/50 border border-brand-gold/30 rounded-xl px-4 py-2 font-bold text-brand-slate outline-none focus:border-brand-gold"
              />
            </div>
          </div>

          <div className="p-5 rounded-2xl bg-gray-50 border border-gray-100 text-sm text-gray-600 mb-8">
            <h4 className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-2">MASA BAŞI KULLANIM</h4>
            Her masaya 1 kart koyun — örneğin 48 masanız varsa 48 adet sipariş verin. Ne kadar çok masada QR olursa, o kadar çok misafir anı bırakır ve etkileşim artar.
          </div>

        </div>

        {/* Footer actions */}
        <div className="bg-white border-t border-brand-gold/20 p-6 flex flex-col gap-4 shadow-[0_-4px_20px_rgba(0,0,0,0.05)]">
          <div className="text-sm">
            <div className="flex justify-between text-gray-500 mb-1">
              <span>Tam paket (kampanya)</span>
              <span className="line-through text-gray-400 mr-2">2.490 TL</span>
              <span className="text-brand-slate font-medium">2.000 TL</span>
            </div>
            <div className="flex justify-between text-[#25D366] font-medium mb-1 text-xs">
              <span>Kartlar - 50 ad. (50 dahil)</span>
              <span>0 TL</span>
            </div>
            {additionalPrice > 0 && (
              <div className="flex justify-between text-gray-500 mb-1 text-xs">
                <span>Ek {selectedQuantity - 50} kart x {sizePrice} TL</span>
                <span>{additionalPrice.toLocaleString()} TL</span>
              </div>
            )}
            <div className="text-[10px] text-gray-400 mt-2 mb-3">1-50 kart aynı kampanya fiyatında. 50 üstü kart model fiyatına göre eklenir.</div>
            <div className="flex justify-between font-bold text-brand-slate pt-3 border-t border-gray-100 text-base">
              <span>Toplam</span>
              <span>{totalDisplayPrice.toLocaleString()} TL</span>
            </div>
          </div>
          
          <button 
            onClick={handleAddToCart}
            disabled={added}
            className={`w-full py-4 rounded-xl font-bold text-white transition-all shadow-md flex justify-center items-center ${
              added ? 'bg-green-600' : 'bg-[#B07D8B] hover:bg-[#9a6c79]'
            }`}
          >
            {added ? 'Sepete Eklendi!' : `Sepete Ekle · ${totalDisplayPrice.toLocaleString()} TL`}
          </button>
        </div>

      </div>
    </>
  );
}
