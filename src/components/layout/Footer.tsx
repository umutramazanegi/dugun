import { Heart } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { formatWhatsAppNumber } from "../../lib/utils";

export function Footer() {
  const location = useLocation();
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const isLiveView = location.pathname.startsWith('/davetiye/') || location.pathname.startsWith('/ani-duvari/');

  useEffect(() => {
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.whatsappNumber) setWhatsappNumber(data.whatsappNumber);
      })
      .catch(err => console.error(err));
  }, []);

  if (isLiveView) return null;

  const targetPhone = formatWhatsAppNumber(whatsappNumber || '905435073342');
  const supportText = encodeURIComponent('Merhaba Polimersoft Düğün! Hızlı destek almak istiyorum.');

  return (
    <footer className="bg-white border-t border-brand-gold/10 px-4 sm:px-12 py-12 flex flex-col justify-between min-h-[188px]">
      <div className="max-w-7xl mx-auto w-full">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-12">
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-brand-gold uppercase tracking-widest mb-2">Hizmetlerimiz</span>
            <ul className="text-xs text-brand-slate/60 space-y-2 font-medium">
              <li>Dijital Davetiye Tasarımı</li>
              <li>QR Kodlu Anı Albümü</li>
              <li>Canlı Anı Duvarı</li>
              <li>Fiziksel Masa Kartları</li>
            </ul>
          </div>
          
          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-brand-gold uppercase tracking-widest mb-2">Hızlı Paketler</span>
            <ul className="text-xs text-brand-slate/60 space-y-2 font-medium">
              <li>Başlangıç (650 TL)</li>
              <li>Anı Albümü (850 TL)</li>
              <li>Tam Paket (2.000 TL)</li>
            </ul>
          </div>

          <div className="flex flex-col gap-2">
            <span className="text-[10px] font-bold text-brand-gold uppercase tracking-widest mb-2">Neden Biz?</span>
            <ul className="text-xs text-brand-slate/60 space-y-2 font-medium">
              <li>Aynı Gün Kurulum</li>
              <li>Kişiye Özel Tasarım</li>
              <li>7/24 WhatsApp Destek</li>
            </ul>
          </div>
          
          <div className="flex flex-col gap-3">
            <span className="text-[10px] font-bold text-brand-gold uppercase tracking-widest mb-1">Sipariş Hattı</span>
            <a 
              href={`https://wa.me/${targetPhone}?text=${supportText}`} 
              target="_blank" 
              rel="noreferrer"
              className="bg-brand-sage/10 p-3 rounded-lg border border-brand-sage/20 w-fit hover:bg-brand-sage/20 transition-colors"
            >
              <span className="text-xs font-bold text-brand-sage flex items-center gap-2">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/>
                </svg>
                Hemen Destek Al
              </span>
            </a>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row justify-between items-center pt-6 border-t border-brand-gold/10 text-[10px] text-brand-slate/40 font-bold uppercase tracking-widest gap-4 sm:gap-0">
          <span className="normal-case">dugun.polimersoft.com</span>
          <span>© 2026 Polimersoft — Dijital Düğün Davetiyesi Platformu</span>
        </div>
      </div>
    </footer>
  );
}
