import { Link, useLocation } from "react-router-dom";
import { useState, useEffect } from "react";
import { X } from "lucide-react";

export function Footer() {
  const location = useLocation();
  const [modalContent, setModalContent] = useState<string | null>(null);

  const isLiveView = location.pathname.startsWith('/davetiye/') || location.pathname.startsWith('/ani-duvari/');

  if (isLiveView) return null;

  const contentMap = {
    dijital: {
      title: "Dijital Düğün Davetiyesi",
      body: `
Kağıt davetiye yerine tek link: düğün bilgileriniz, geri sayım, salon konumu ve anı yükleme alanı aynı sayfada. Düğün Sepetim ile dakikalar içinde hazır.

**Tam Paket — Önerilen**

**Dijital düğün davetiyesi nedir?**
Misafirlerinize WhatsApp veya SMS ile gönderdiğiniz online davetiyedir. Tarih, saat, mekan haritası ve düğün günü fotoğraf yükleme alanı tek ekranda toplanır. Uygulama indirmeye gerek yoktur.

**Neden DüğünSepetim?**
Animasyonlu geri sayım, Google Maps yol tarifi, canlı anı duvarı ve gelin-damat paneli bir arada. Geri sayım bitince sayfa otomatik anı duvarına dönüşür; misafirler QR veya link ile fotoğraf ve video bırakır.

**Kimler için uygun?**
Düğün, nişan, kına ve sünnet gibi törenlerde hızlı paylaşım isteyen çiftler için. Baskılı masa QR kartı da ekleyerek salonda etkileşimi artırabilirsiniz.
      `
    },
    qr: {
      title: "Düğün QR Fotoğraf Toplama",
      body: `
Misafirler telefon kamerasıyla QR okutur, anında fotoğraf ve video yükler. WhatsApp grupları dağılmaz; tüm anılar tek albümde toplanır.

**Tam Paket — Önerilen**

**QR ile düğün fotoğrafı nasıl toplanır?**
Masa QR kartını veya dijital davetiye linkini paylaşın. Misafir QR okutunca yükleme sayfası açılır; uygulama indirmeden fotoğraf, video ve kısa mesaj bırakabilir.

**Canlı anı duvarı**
Yüklenen içerikler panelde ve isteğe bağlı canlı duvarda görünür. Düğün boyunca salon ekranında veya telefonda anıları takip edebilirsiniz.

**Düğün Sepetim farkı**
Dijital davetiye + QR albüm + masa kartı aynı pakette. dugunsepetim.org üzerinden kurulum aynı gün tamamlanır; WhatsApp destek devam eder.
      `
    },
    masa: {
      title: "Düğün Masa QR Kartı",
      body: `
Her masaya konan QR kart, misafirlerin anı bırakma oranını ciddi artırır. Tenteli masa kartı veya el kartı ile salonunuzda görünür bir davet oluşturun.

**Tam Paket — Önerilen**

**Masa QR kartı ne işe yarar?**
Misafir telefonunu çıkarıp QR okutur; yükleme sayfası açılır. Fotoğraf, video ve dilekler doğrudan sizin dijital albümünüze düşer. Uygulama kurulumu gerekmez.

**Tasarım ve baskı**
DüğünSepetim’de masa kartı ve el kartı seçenekleri vardır. Baskısız alımda tasarım dahil; onayınıza sunulur. Dijital paketle birlikte veya ayrı sipariş edebilirsiniz.

**Davetiye ile birlikte**
Dijital düğün davetiyesi + masa QR + canlı anı duvarı tek ekosistemde çalışır. Link paylaşımı uzaktan, QR kart salonda — ikisi birden en yüksek etkileşimi verir.
      `
    },
    kvkk: {
      title: "KVKK Aydınlatma Metni",
      body: `
**Son güncelleme: Haziran 2026**

**Veri sorumlusu**
AnıQR hizmeti kapsamında kişisel verileriniz, hizmeti sunan işletme tarafından 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında işlenmektedir.

**İşlenen veriler**
Yüklenen fotoğraf ve videolar
İsteğe bağlı misafir adı ve anı notu
Yükleme zamanı ve teknik log kayıtları

**İşleme amacı**
Veriler yalnızca etkinlik sahibi (gelin-damat) ile paylaşılmak üzere dijital anı albümü oluşturmak amacıyla işlenir. Üçüncü taraflara pazarlama amacıyla satılmaz.

**Saklama süresi**
Paket türüne göre 30 veya 60 gün sonunda veriler otomatik olarak silinir. Etkinlik sahibi bu süre içinde verileri indirebilir veya silme talebinde bulunabilir.

**Haklarınız**
KVKK md. 11 kapsamında erişim, düzeltme, silme ve itiraz haklarınız için etkinlik sahibi veya hizmet sağlayıcı ile iletişime geçebilirsiniz.

**Yükleme onayı**
Fotoğraf yükleme ekranındaki onay kutusunu işaretleyerek bu metni okuduğunuzu ve verilerinizin belirtilen amaçla işlenmesine rıza gösterdiğinizi kabul etmiş olursunuz.
      `
    }
  };

  const renderModalContent = (content: string) => {
    return content.split('\n').map((line, index) => {
      if (line.startsWith('**') && line.endsWith('**')) {
        return <h4 key={index} className="font-bold text-brand-slate mt-4 mb-2">{line.replace(/\*\*/g, '')}</h4>;
      }
      if (line.trim() === '') return null;
      return <p key={index} className="text-sm text-brand-slate/70 mb-2">{line}</p>;
    });
  };

  return (
    <footer className="bg-brand-ivory border-t border-brand-gold/10 px-4 py-12 flex flex-col items-center justify-center text-center">
      <div className="text-xl font-serif text-brand-slate mb-4">
        Polimersoft.com
      </div>
      
      <div className="text-sm text-brand-slate/80 mb-2">
        © 2026 Polimersoft — dugun.polimersoft.com
      </div>
      <div className="text-xs text-brand-slate/60 mb-8">
        Dijital düğün davetiyesi ve QR anı albümü
      </div>
      
      <div className="flex flex-wrap justify-center gap-4 sm:gap-8 text-sm font-medium text-brand-slate/80">
        <Link to="/sablonlar" className="hover:text-brand-gold transition-colors">Ürünler</Link>
        <button onClick={() => setModalContent('dijital')} className="hover:text-brand-gold transition-colors">Dijital davetiye</button>
        <button onClick={() => setModalContent('qr')} className="hover:text-brand-gold transition-colors">QR fotoğraf</button>
        <button onClick={() => setModalContent('masa')} className="hover:text-brand-gold transition-colors">Masa QR</button>
        <button onClick={() => setModalContent('kvkk')} className="hover:text-brand-gold transition-colors">KVKK</button>
      </div>

      {modalContent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-slate/80 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg max-h-[80vh] flex flex-col overflow-hidden text-left relative shadow-2xl animate-fade-in-up">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
              <h3 className="font-serif text-xl text-brand-slate">{contentMap[modalContent as keyof typeof contentMap].title}</h3>
              <button 
                onClick={() => setModalContent(null)}
                className="p-2 bg-gray-100 text-gray-500 hover:text-gray-800 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto">
              {renderModalContent(contentMap[modalContent as keyof typeof contentMap].body)}
            </div>
            <div className="p-4 border-t border-gray-100 bg-gray-50/50 text-right">
              <button 
                onClick={() => setModalContent(null)}
                className="px-6 py-2 bg-brand-slate text-white rounded-lg text-sm font-medium hover:bg-brand-slate-light transition-colors"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
}
