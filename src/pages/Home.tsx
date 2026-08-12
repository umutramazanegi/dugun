import { Link } from "react-router-dom";
import { useState } from "react";
import { pricingPackages, reviews } from "../data/mockData";
import { Check, Star, Play, MapPin, Share2, Camera, Quote, ArrowRight, Zap, Shield, Smartphone, Plus, Minus } from "lucide-react";

import weddingCoupleLaughing from "../assets/images/wedding_couple_laughing_1786486955240.jpg";
import weddingOliveTable from "../assets/images/wedding_olive_table_1786486967215.jpg";
import weddingFirstDance from "../assets/images/wedding_first_dance_1786486978474.jpg";
import weddingGuestsCheering from "../assets/images/wedding_guests_cheering_1786486990301.jpg";

function AccordionItem({ title, content }: { title: string, content: string }) {
  const [isOpen, setIsOpen] = useState(false);
  
  return (
    <div className="border border-brand-gold/20 rounded-2xl mb-4 bg-white overflow-hidden transition-all duration-300">
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-6 text-left"
      >
        <span className="font-medium text-brand-slate text-lg">{title}</span>
        {isOpen ? (
          <Minus className="w-5 h-5 text-brand-gold shrink-0" />
        ) : (
          <Plus className="w-5 h-5 text-brand-gold shrink-0" />
        )}
      </button>
      <div 
        className={`px-6 overflow-hidden transition-all duration-300 ease-in-out ${isOpen ? 'max-h-96 pb-6 opacity-100' : 'max-h-0 opacity-0'}`}
      >
        <p className="text-brand-slate/70 font-light leading-relaxed">
          {content}
        </p>
      </div>
    </div>
  );
}

export function Home() {
  return (
    <div className="w-full">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-brand-ivory pt-24 pb-32">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div className="flex flex-col gap-6 text-left">
            
            <h1 className="text-5xl md:text-6xl font-serif leading-[1.1] text-brand-slate">
              Düğün gecenizin en güzel <span className="italic text-brand-gold">anıları</span> tek yerde.
            </h1>
            
            <p className="text-lg text-brand-slate/70 leading-relaxed max-w-md">
              Polimersoft ile dijital davetiyenizi oluşturun, misafirlerinizin çektiği tüm fotoğraf ve videoları anlık olarak <strong>Canlı Anı Duvarı</strong>'nda sergileyin.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 pt-2">
              <Link to="/siparis" className="bg-brand-gold text-white px-8 py-4 rounded-xl shadow-lg shadow-brand-gold/20 font-bold flex flex-col items-start hover:bg-brand-gold-light transition-all">
                <span className="text-[10px] uppercase tracking-widest opacity-80">En Çok Tercih Edilen</span>
                <span className="text-lg">Tam Paketi Seç</span>
              </Link>
              <Link to="/sablonlar" className="bg-white border border-brand-gold/30 text-brand-slate px-8 py-4 rounded-xl font-bold flex flex-col items-start hover:bg-brand-ivory transition-all shadow-sm">
                <span className="text-[10px] uppercase tracking-widest opacity-60">Tüm Tasarımlar</span>
                <span className="text-lg">Ürünleri İncele</span>
              </Link>
            </div>
            
            <div className="flex items-center gap-6 pt-4 border-t border-brand-gold/10 mt-2">
              <div className="flex -space-x-3">
                <div className="w-10 h-10 rounded-full border-2 border-white bg-brand-rose flex items-center justify-center text-[10px] text-white font-bold">A+E</div>
                <div className="w-10 h-10 rounded-full border-2 border-white bg-brand-sage flex items-center justify-center text-[10px] text-white font-bold">M+C</div>
                <div className="w-10 h-10 rounded-full border-2 border-white bg-brand-gold flex items-center justify-center text-[10px] text-white font-bold">S+K</div>
              </div>
              <p className="text-xs text-brand-slate/60">
                <strong>100 Mutlu Çift</strong><br/>
                250 Anı Biriktirildi
              </p>
            </div>
          </div>
          
          <div className="h-[500px] relative hidden md:block">
            <div className="absolute inset-0 bg-brand-gold/5 rounded-[40px] border border-brand-gold/20 flex items-center justify-center overflow-hidden">
              <div className="grid grid-cols-2 gap-4 p-8 w-full h-full">
                <div className="bg-white p-2 shadow-xl rotate-[-3deg] h-fit transform hover:rotate-0 transition-transform">
                  <div className="w-full aspect-square bg-brand-rose/20 rounded-sm mb-2 relative overflow-hidden">
                    <img src={weddingCoupleLaughing} alt="Mutluluk Karesi" className="absolute inset-0 w-full h-full object-cover" />
                  </div>
                  <div className="text-[10px] font-bold text-brand-slate">Buse & Emre</div>
                  <div className="text-[8px] text-brand-slate/50 italic">"Harika bir gece!"</div>
                </div>
                
                <div className="bg-white p-2 shadow-xl rotate-[5deg] h-fit translate-y-12 transform hover:rotate-0 transition-transform">
                  <div className="w-full aspect-square bg-brand-sage/20 rounded-sm mb-2 relative overflow-hidden">
                    <img src={weddingOliveTable} alt="Zeytin Dalı Konsept" className="absolute inset-0 w-full h-full object-cover" />
                  </div>
                  <div className="text-[10px] font-bold text-brand-slate">Canan Hanım</div>
                  <div className="text-[8px] text-brand-slate/50 italic">"Çok eğleniyoruz :)"</div>
                </div>
                
                <div className="bg-white p-2 shadow-xl rotate-[-6deg] h-fit -translate-y-4 transform hover:rotate-0 transition-transform">
                  <div className="w-full aspect-square bg-brand-gold/20 rounded-sm mb-2 relative overflow-hidden">
                    <img src={weddingFirstDance} alt="İlk Dans" className="absolute inset-0 w-full h-full object-cover" />
                  </div>
                  <div className="text-[10px] font-bold text-brand-slate">Mert Bey</div>
                  <div className="text-[8px] text-brand-slate/50 italic">"Muazzam organizasyon"</div>
                </div>
                
                <div className="bg-white p-2 shadow-xl rotate-[2deg] h-fit translate-y-8 transform hover:rotate-0 transition-transform">
                  <div className="w-full aspect-square bg-brand-rose/10 rounded-sm mb-2 relative overflow-hidden">
                    <img src={weddingGuestsCheering} alt="Sonsuz mutluluklar" className="absolute inset-0 w-full h-full object-cover" />
                  </div>
                  <div className="text-[10px] font-bold text-brand-slate">Melis & Arda</div>
                  <div className="text-[8px] text-brand-slate/50 italic">"Sonsuz mutluluklar"</div>
                </div>
              </div>
              
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-md border border-brand-gold/30 px-6 py-3 rounded-full flex items-center gap-4 shadow-2xl">
                <div className="w-8 h-8 rounded-full bg-brand-gold flex items-center justify-center text-white">
                  <Camera className="w-4 h-4" />
                </div>
                <span className="text-xs font-bold text-brand-slate whitespace-nowrap">Misafirlerin Anlık Fotoğraf Yüklüyor...</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ / Info Section */}
      <section className="py-24 bg-brand-ivory" id="paketler">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-serif text-brand-slate mb-4">Paketinizi Seçin</h2>
            <p className="text-brand-slate/60 font-light">İhtiyacınıza uygun dijital ve fiziksel paketlerimiz.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto">
            {pricingPackages.map((pkg) => (
              <div 
                key={pkg.id} 
                className={`relative rounded-3xl p-8 transition-all ${
                  pkg.recommended 
                    ? 'bg-white border-2 border-brand-gold shadow-xl shadow-brand-gold/10 transform md:-translate-y-4' 
                    : 'bg-white/80 border border-brand-slate/10 shadow-lg hover:shadow-xl'
                }`}
              >
                {pkg.recommended && (
                  <span className="absolute -top-4 left-1/2 -translate-x-1/2 bg-brand-gold text-white px-4 py-1 rounded-full text-xs font-semibold tracking-wider uppercase shadow-md">
                    Önerilen
                  </span>
                )}
                
                <h3 className="text-2xl font-serif mb-2">{pkg.name}</h3>
                <p className="text-sm text-brand-slate/60 font-light h-10 mb-6">{pkg.description}</p>
                <div className="text-4xl font-light text-brand-slate mb-8 pb-8 border-b border-brand-slate/10">
                  {pkg.price}
                </div>
                
                <ul className="space-y-4 mb-8">
                  {pkg.features.map((feature, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <Check className="w-5 h-5 text-brand-gold shrink-0 mt-0.5" />
                      <span className="text-sm text-brand-slate/80 leading-tight">{feature}</span>
                    </li>
                  ))}
                </ul>
                
                <Link 
                  to={`/siparis?paket=${pkg.id}`}
                  className={`block w-full py-4 rounded-xl text-center font-medium transition-colors ${
                    pkg.recommended
                      ? 'bg-brand-slate text-white hover:bg-brand-slate-light shadow-md'
                      : 'bg-brand-ivory text-brand-slate hover:bg-brand-ivory-dark border border-brand-slate/10'
                  }`}
                >
                  Bu Paketi Seç
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-24 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl md:text-5xl font-serif text-brand-slate mb-6">
            Polimersoft: Dijital Davetiye ve QR Anı Albümü
          </h2>
          <p className="text-brand-slate/70 font-light leading-relaxed mb-8 max-w-3xl mx-auto">
            Polimersoft — dugun.polimersoft.com adresindeki dijital düğün platformudur. Misafirleriniz QR okutarak veya davetiye linkinizden fotoğraf, video ve güzel dileklerini paylaşır. Animasyonlu geri sayım, Google Maps yol tarifi, canlı anı duvarı ve gelin-damat paneli tek pakette; masa QR kartları ile salon etkileşimini artırın.
          </p>
          
          <div className="flex flex-wrap justify-center gap-4 mb-16">
            <span className="text-brand-gold font-medium px-4 py-2 bg-brand-gold/5 rounded-full text-sm">Ürünler</span>
            <span className="text-brand-gold font-medium px-4 py-2 bg-brand-gold/5 rounded-full text-sm">Dijital düğün davetiyesi</span>
            <span className="text-brand-gold font-medium px-4 py-2 bg-brand-gold/5 rounded-full text-sm">Düğün QR fotoğraf</span>
            <span className="text-brand-gold font-medium px-4 py-2 bg-brand-gold/5 rounded-full text-sm">Masa QR kartı</span>
          </div>

          <div className="max-w-3xl mx-auto">
            <AccordionItem 
              title="Polimersoft Dijital Düğün nedir?" 
              content="Misafirlerinizin uygulamasız, sadece QR kod okutarak düğününüze dair tüm bilgilere (konum, tarih, saat) erişebildiği ve gecenin tüm fotoğraf/videolarını canlı olarak yükleyebildiği dijital bir platformdur." 
            />
            <AccordionItem 
              title="QR ile düğün fotoğrafı nasıl toplanır?" 
              content="Her masaya yerleştireceğimiz size özel masa QR kartları sayesinde, misafirleriniz telefon kameralarını okutarak doğrudan yükleme ekranına ulaşır. Tek tuşla kendi çektikleri anıları anında anı duvarınıza ekleyebilirler." 
            />
            <AccordionItem 
              title="Dijital düğün davetiyesi ne işe yarar?" 
              content="Matbaa, kağıt ve kargo masrafları olmadan; doğa dostu ve çok daha şık bir yöntemle saniyeler içinde binlerce kişiye ulaşmanızı sağlar. Aynı zamanda LCV (katılım onayı) takibini otomatik yapar." 
            />
            <AccordionItem 
              title="Masa QR kartı gerekli mi?" 
              content="Misafirlerin gece boyu anlık fotoğraf ve video yüklemesi için masalarda bulunması oldukça pratik ve gereklidir. İsterseniz bu kartların tasarımını ve basımını da biz üstleniyoruz." 
            />
          </div>
        </div>
      </section>

      {/* Feature Badges */}
      <section className="border-y border-brand-slate/5 bg-white/50 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-gold/10 flex items-center justify-center text-brand-gold">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl">Aynı Gün Kurulum</h3>
              <p className="text-sm text-brand-slate/60 font-light max-w-xs">Bilgileriniz gelir gelmez davetiyeniz ve paneliniz aynı gün hazır.</p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-sage/10 flex items-center justify-center text-brand-sage">
                <Shield className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl">Tasarım Bizden</h3>
              <p className="text-sm text-brand-slate/60 font-light max-w-xs">Şablon seçin, metinlerinizi iletin. Tüm yerleşimleri biz yapıyoruz.</p>
            </div>
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-rose/10 flex items-center justify-center text-brand-rose">
                <Smartphone className="w-6 h-6" />
              </div>
              <h3 className="font-serif text-xl">WhatsApp Destek</h3>
              <p className="text-sm text-brand-slate/60 font-light max-w-xs">Sipariş öncesi ve sonrası WhatsApp üzerinden birebir anında destek.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-24 bg-brand-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <div className="flex justify-center gap-1 mb-4">
              {[1,2,3,4,5].map(i => <Star key={i} className="w-5 h-5 fill-brand-gold text-brand-gold" />)}
            </div>
            <h2 className="text-4xl font-serif text-brand-slate mb-4">Çiftler Ne Diyor?</h2>
            <p className="text-brand-slate/60 font-light">100 mutlu çift ve 250 toplanan anı.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {reviews.map((review) => (
              <div key={review.id} className="bg-white p-6 rounded-2xl shadow-sm border border-brand-slate/5">
                <div className="flex items-center justify-between mb-4">
                  <span className="font-medium text-brand-slate">{review.name}</span>
                  <span className="text-[10px] uppercase font-bold text-brand-slate/40 tracking-wider bg-gray-50 px-2 py-1 rounded-sm">
                    {review.source}
                  </span>
                </div>
                <div className="flex gap-1 mb-3">
                  {[...Array(review.rating)].map((_, i) => (
                    <Star key={i} className="w-3 h-3 fill-brand-gold text-brand-gold" />
                  ))}
                </div>
                <p className="text-sm text-brand-slate/70 font-light italic">"{review.text}"</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
