import React, { useEffect, useState } from 'react';
import { ArrowLeft, Heart } from 'lucide-react';
import { useI18n } from '../i18n';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { navigate } from '../lib/router';
import { api, type PublicSite } from '../lib/api';
import { Button } from '../components/ui';

export type LegalKind = 'kvkk' | 'cerez-politikasi' | 'gizlilik-politikasi' | 'kullanim-kosullari';

const TITLES: Record<LegalKind, string> = {
  kvkk: 'KVKK Aydınlatma Metni',
  'cerez-politikasi': 'Çerez Politikası',
  'gizlilik-politikasi': 'Gizlilik Politikası',
  'kullanim-kosullari': 'Kullanım Koşulları',
};

const DEFAULTS: Record<LegalKind, string> = {
  kvkk: `Veri Sorumlusu: Polimersoft

Polimersoft, 6698 sayılı Kişisel Verilerin Korunması Kanunu kapsamında veri sorumlusu olarak hareket eder. Bu metin, dijital davetiye hizmetimizde kişisel verilerin nasıl işlendiğini açıklar.

1. İşlenen veriler
• Hesap bilgileri: kullanıcı adı, e-posta adresi.
• Etkinlik bilgileri: çift adları, tarih, mekân, davetiye metni ve yüklediğiniz fotoğraflar.
• Misafir bilgileri: ad, telefon veya e-posta (varsa), katılım durumu, kişi sayısı ve notlar.
• Anı duvarı içerikleri: misafirlerin yüklediği fotoğraf, video ve mesajlar.

2. İşleme amaçları
• Davetiyenin yayınlanması ve katılım bildirimlerinin toplanması.
• Etkinlik sahibinin davetli listesini ve masa planını yönetebilmesi.
• Hizmet güvenliği, kötüye kullanımın önlenmesi ve yasal yükümlülükler.

3. Hukuki sebep
Veriler sözleşmenin ifası ve meşru menfaat hukuki sebeplerine dayanarak işlenir. Pazarlama iletileri yalnızca açık rızanızla gönderilir.

4. Saklama Yeri ve Süresi
Veriler, Türkiye'de bulunan hizmet aldığımız sunucu altyapısında saklanır. Hesap ve etkinlik verileri üyelik süresi boyunca ve hesap kapatıldıktan sonra en fazla 2 yıl, pazarlama iznine ilişkin kayıtlar izin geri alınana kadar saklanır; yasal saklama süreleri bunun dışındadır. Sürenin sonunda veriler silinir, yok edilir veya anonim hâle getirilir.

5. Aktarım ve güvenlik
Veriler yasal yükümlülükler dışında üçüncü kişilerle paylaşılmaz ve reklam amacıyla satılmaz. Yurt dışına aktarım gerekirse KVKK'nın ilgili hükümlerine uyulur. Her işletmenin verisi ayrı tutulur, erişim yetkiyle sınırlıdır. E-posta doğrulaması ve CAPTCHA ile hesap güvenliği desteklenir. Sitemizde kullanılan Cloudflare Turnstile (CAPTCHA), Google Fonts ve WhatsApp gibi üçüncü taraf hizmetler, hizmetin çalışması için teknik verileri (IP adresi, tarayıcı bilgileri ve çerezler gibi) yurt dışındaki sağlayıcılara aktarabilir; bu aktarımlar KVKK'nın yurt dışına aktarım ve güvenlik önlemlerine ilişkin hükümlerine uygun olarak yapılır ve gerekli idari/teknik tedbirler uygulanır.

6. Haklarınız ve Başvuru
KVKK madde 11 kapsamında bilgi alma, düzeltme, silme, yok etme ve itiraz haklarınızı info@polimersoft.com adresine yazılı olarak iletebilirsiniz; başvurular en geç 30 gün içinde yanıtlanır.

7. Ön Bilgilendirme ve Abonelik Koşulları
Paket fiyatları KDV dahildir ve Türk lirası cinsindendir. Hizmet dijitaldir; ödeme onaylandığında lisans hesabınıza elektronik olarak tanımlanır ve panel erişiminiz açılır. 6502 sayılı Kanun m.15/1-ğ ve Mesafeli Sözleşmeler Yönetmeliği uyarınca dijital hizmetin ifasına başlandığı anda cayma hakkı kullanılamaz; ifaya başlanmamışsa 14 gün içinde iade edilir. Abonelik süre sonunda otomatik yenilenmez; süre bitiminde yenileme talebiniz üzerine uzatılır.`,
  'cerez-politikasi': `Bu politika, Polimersoft dijital davetiye platformunda kullanılan çerezleri açıklar.

1. Zorunlu çerezler
Oturum yönetimi, güvenlik ve dil tercihi için gereklidir. Bu çerezler olmadan panel çalışmaz.

2. Analitik çerezler
Sayfaların nasıl kullanıldığını anlamak için kullanılır; yalnızca onayınızla etkinleşir.

3. Tercih çerezleri
Dil seçimi ve çerez onayı gibi ayarlarınızı hatırlar.

4. Yönetim
Çerez bildirimindeki "Sadece zorunlu çerezler" seçeneğiyle analitik çerezleri kapatabilir, tarayıcı ayarlarınızdan çerezleri silebilirsiniz.`,
  'gizlilik-politikasi': `Polimersoft olarak gizliliğinizi önemsiyoruz.

1. Toplanan bilgiler
Hizmeti sunabilmek için gereken en az veriyi toplarız: hesap bilgileri, etkinlik bilgileri ve misafirlerinizin bıraktığı katılım kayıtları.

2. Kullanım
Bilgiler yalnızca davetiyenizin çalışması, güvenliğin sağlanması ve destek verilmesi için kullanılır. Pazarlama amacıyla üçüncü taraflarla paylaşılmaz.

3. İzolasyon
Her etkinlik ve işletme kendi alanında tutulur. Bir kullanıcı başka bir etkinliğin davetli listesine erişemez.

4. Misafir verileri
Davetiyenize katılım bildirimi bırakan misafirlerin bilgileri yalnızca size görünür; platform yönetimi bu verileri pazarlama amacıyla kullanmaz.

5. İletişim
Gizlilikle ilgili sorularınız için info@polimersoft.com adresine yazabilirsiniz.`,
  'kullanim-kosullari': `Polimersoft dijital davetiye hizmetini kullanarak aşağıdaki koşulları kabul edersiniz.

1. Hizmetin kapsamı
Hizmet; dijital davetiye yayınlama, katılım bildirimi toplama, masa planı oluşturma ve anı duvarı yönetimi sağlar.

2. Hesap güvenliği
Kullanıcı adı ve şifrenizin gizliliğinden siz sorumlusunuz. Yetkisiz erişimi fark ettiğinizde derhal bildirin.

3. Kabul edilebilir kullanım
Davetiyenize eklediğiniz tüm içerikten siz sorumlusunuz. Rahatsız edici, yanıltıcı veya hak ihlali içeren içerik yasaktır. Anı duvarına yüklenen içerikleri denetleme hakkımız saklıdır.

4. Misafir verileri
Davetli listenizi ve misafir bilgilerini hukuka uygun şekilde toplamak sizin sorumluluğunuzdadır.

5. Lisans ve ödeme
Paket süreleri ve limitleri satın aldığınız plana göre belirlenir. Süre bitiminde davetiye yayından kalkar; verileriniz arşivde kalır.

6. Sorumluluk
Üçüncü taraf servislerden kaynaklanan kesintilerden Polimersoft sorumlu tutulamaz.

7. Değişiklikler
Koşullar güncellenebilir; önemli değişiklikler e-posta ile bildirilir.`,
};

export function Legal({ kind }: { kind: LegalKind }) {
  const { t } = useI18n();
  const [site, setSite] = useState<PublicSite | null>(null);

  useEffect(() => {
    api.get<PublicSite>('/public/site').then(setSite).catch(() => setSite(null));
    document.title = `${TITLES[kind]} · Polimersoft`;
  }, [kind]);

  const map: Record<LegalKind, string | undefined> = {
    kvkk: site?.kvkk_text,
    'cerez-politikasi': site?.cookie_policy_text,
    'gizlilik-politikasi': site?.privacy_policy_text,
    'kullanim-kosullari': site?.terms_text,
  };
  const body = (map[kind] && map[kind]!.trim()) || DEFAULTS[kind];

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-sand">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
          <a href="/" className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-ivory"><Heart className="h-4 w-4" /></span>
            <span className="font-display font-semibold text-ink">Polimersoft</span>
          </a>
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <Button variant="ghost" size="sm" onClick={() => navigate('/login')}>{t('nav.login')}</Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">
        <button onClick={() => navigate('/')} className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink">
          <ArrowLeft className="h-4 w-4 rtl-flip" /> {t('common.back')}
        </button>
        <h1 className="font-display text-3xl font-light tracking-tight text-ink">{TITLES[kind]}</h1>
        <p className="mt-1 text-[11px] uppercase tracking-[0.16em] text-muted">
          Son güncelleme: {new Date().toLocaleDateString('tr-TR')} · Veri sorumlusu: Polimersoft
        </p>
        <article className="mt-8 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-soft">{body}</article>
      </main>
      <footer className="border-t border-sand px-4 py-6 text-center text-[11px] text-muted">
        Polimersoft · Gaziosmanpaşa, İstanbul · +90 543 507 33 42 · info@polimersoft.com
      </footer>
    </div>
  );
}
