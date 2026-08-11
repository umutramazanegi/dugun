import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext";
import { ArrowRight, Trash2 } from "lucide-react";
import { formatWhatsAppNumber } from "../lib/utils";

export function Cart() {
  const { items, removeFromCart, updateQuantity, total } = useCart();

  const handleWhatsAppOrder = () => {
    let orderDetails = items.map(item => `- ${item.name} (${item.quantity} adet): ${item.price * item.quantity} TL`).join('\n');
    const rawText = `Merhaba Polimersoft Düğün! Sepetimdeki ürünleri sipariş vermek istiyorum.\n\nSipariş Özeti:\n${orderDetails}\n\nToplam: ${total.toLocaleString()} TL\n\n🔗 dugun.polimersoft.com üzerinden geliyorum.`;
    const targetPhone = formatWhatsAppNumber('905435073342'); // You can fetch this from API if needed
    const url = `https://wa.me/${targetPhone}?text=${encodeURIComponent(rawText)}`;
    window.open(url, '_blank');
  };

  if (items.length === 0) {
    return (
      <div className="min-h-screen bg-brand-ivory pt-24 pb-24 text-center">
        <h1 className="text-4xl font-serif text-brand-slate mb-6">Sepetiniz Boş</h1>
        <p className="text-brand-slate/60 mb-8">Henüz sepetinize bir ürün eklemediniz.</p>
        <Link to="/sablonlar" className="inline-block px-8 py-3 bg-brand-gold text-white font-medium rounded-xl shadow-md">
          Alışverişe Başla
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-ivory pt-12 pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10">
          <span className="text-brand-gold text-xs font-bold uppercase tracking-widest block mb-1">ALIŞVERİŞ SEPETİ</span>
          <h1 className="text-4xl font-serif text-brand-slate">Sepetim</h1>
          <p className="text-sm text-brand-slate/60 mt-2">{items.length} ürün • {total.toLocaleString()} TL</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-6">
            {items.map(item => (
              <div key={item.id} className="bg-white p-6 rounded-2xl shadow-sm border border-brand-slate/10 flex flex-col sm:flex-row gap-6">
                <div className="flex-1">
                  <span className="text-[10px] font-bold text-brand-gold uppercase tracking-wider block mb-1">
                    {item.type === 'print' ? 'BASKI EKSTRA' : 'DİJİTAL PAKET'}
                  </span>
                  <h3 className="text-lg font-serif text-brand-slate mb-2">{item.name}</h3>
                  <div className="space-y-1 text-xs text-brand-slate/70">
                    {item.details && Object.entries(item.details).map(([key, value]) => (
                      <div key={key}>• {value as string}</div>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col sm:items-end justify-between gap-4">
                  <div className="text-lg font-bold text-brand-slate">
                    {(item.price * item.quantity).toLocaleString()} TL
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-3 border border-gray-200 rounded-full px-3 py-1">
                      <button 
                        onClick={() => updateQuantity(item.id, Math.max(1, item.quantity - 1))}
                        className="text-gray-400 hover:text-brand-slate"
                      >-</button>
                      <span className="text-sm font-medium w-6 text-center">{item.quantity}</span>
                      <button 
                        onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        className="text-gray-400 hover:text-brand-slate"
                      >+</button>
                    </div>
                    <button 
                      onClick={() => removeFromCart(item.id)}
                      className="text-rose-500 text-xs font-bold uppercase tracking-wider flex items-center gap-1 hover:text-rose-600"
                    >
                      <Trash2 className="w-3 h-3" /> Kaldır
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="w-full lg:w-96">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-brand-slate/10 sticky top-24">
              <h3 className="text-xl font-serif text-brand-slate mb-6">Sipariş Özeti</h3>
              <div className="space-y-3 text-sm mb-6 border-b border-gray-100 pb-6">
                <div className="flex justify-between text-brand-slate/70">
                  <span>Ürün adedi</span>
                  <span>{items.reduce((sum, item) => sum + item.quantity, 0)}</span>
                </div>
                <div className="flex justify-between font-bold text-lg text-brand-slate pt-2 border-t border-gray-100 mt-2">
                  <span>Toplam</span>
                  <span>{total.toLocaleString()} TL</span>
                </div>
              </div>

              <div className="space-y-4">
                <button 
                  onClick={handleWhatsAppOrder}
                  className="w-full py-3.5 bg-[#25D366] hover:bg-[#1EBE5D] text-white rounded-xl font-medium transition-colors shadow-md flex items-center justify-center gap-2"
                >
                  Siparişi Tamamla <ArrowRight className="w-4 h-4" />
                </button>
                <p className="text-xs text-center text-gray-400">
                  Sipariş detayları WhatsApp üzerinden iletilecektir.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
