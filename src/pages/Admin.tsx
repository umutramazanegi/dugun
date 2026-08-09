import { useState, useEffect, type FormEvent } from "react";
import { Users, Image as ImageIcon, Settings, Download, Trash2, Lock, Check, Edit3, Plus, ExternalLink, Sparkles, Heart, FileText, Landmark, Calendar, MapPin, Music } from "lucide-react";
import { memoryWallPosts } from "../data/mockData";

export interface InvitationRecord {
  id?: number;
  slug: string;
  brideName: string;
  groomName: string;
  brideParents?: string;
  groomParents?: string;
  weddingDate?: string;
  location?: string;
  kinaDate?: string;
  kinaLocation?: string;
  ibanNumber?: string;
  ibanHolder?: string;
  templateId?: string;
  pin?: string;
  audioUrl?: string;
}

export function Admin() {
  const [activeTab, setActiveTab] = useState<'invitations' | 'rsvps' | 'wall' | 'settings' | 'platform_stats'>('invitations');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userRole, setUserRole] = useState<'admin' | 'company' | null>(null);
  const [loginType, setLoginType] = useState<'platform' | 'company'>('company');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [platformSettings, setPlatformSettings] = useState<Record<string, string>>({});
  
  // Platform Settings State
  const [whatsappNumber, setWhatsappNumber] = useState('05435073342');
  const [newUser, setNewUser] = useState({ username: '', password: '' });
  const [saveMessage, setSaveMessage] = useState('');

  // Invitations List State
  const [invitationsList, setInvitationsList] = useState<InvitationRecord[]>([]);
  const [editingSlug, setEditingSlug] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);

  // Form State for editing/creating invitation
  const [formRecord, setFormRecord] = useState<InvitationRecord>({
    slug: 'umut-ayse',
    brideName: 'Ayşe',
    groomName: 'Umut',
    brideParents: 'Fatma & Ali Yılmaz',
    groomParents: 'Aysel & Hasan Demir',
    weddingDate: '2026-09-15T19:30',
    location: 'Boğaz Garden Wedding, Beşiktaş / İstanbul',
    kinaDate: '14 Eylül 2026 - 19:00',
    kinaLocation: 'Lale Sultan Kına Salonu, Beşiktaş / İstanbul',
    ibanNumber: 'TR12 0006 2000 0000 0000 0000 00',
    ibanHolder: 'Umut Demir',
    templateId: 'gokyuzu',
    pin: '1234',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=wedding-piano-113527.mp3'
  });

  const fetchInvitations = () => {
    fetch('/api/invitations')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setInvitationsList(data);
          if (data.length > 0 && !editingSlug) {
            selectInvitationForEdit(data[0]);
          }
        }
      })
      .catch(err => console.error(err));
  };

  const selectInvitationForEdit = (item: InvitationRecord) => {
    setIsCreatingNew(false);
    setEditingSlug(item.slug);

    // Format ISO string for datetime-local input if present
    let formattedDate = item.weddingDate ? item.weddingDate.substring(0, 16) : '2026-09-15T19:30';

    setFormRecord({
      slug: item.slug || '',
      brideName: item.brideName || '',
      groomName: item.groomName || '',
      brideParents: item.brideParents || '',
      groomParents: item.groomParents || '',
      weddingDate: formattedDate,
      location: item.location || '',
      kinaDate: item.kinaDate || '',
      kinaLocation: item.kinaLocation || '',
      ibanNumber: item.ibanNumber || '',
      ibanHolder: item.ibanHolder || '',
      templateId: item.templateId || 'gokyuzu',
      pin: item.pin || '1234',
      audioUrl: item.audioUrl || ''
    });
  };

  const handleStartNewInvitation = () => {
    setIsCreatingNew(true);
    setEditingSlug(null);
    setFormRecord({
      slug: `yeni-davetiye-${Date.now().toString().slice(-4)}`,
      brideName: '',
      groomName: '',
      brideParents: '',
      groomParents: '',
      weddingDate: '2026-09-15T19:30',
      location: '',
      kinaDate: '',
      kinaLocation: '',
      ibanNumber: '',
      ibanHolder: '',
      templateId: 'gokyuzu',
      pin: '1234',
      audioUrl: ''
    });
  };

  useEffect(() => {
    if (isLoggedIn) {
      fetchInvitations();

      if (userRole === 'admin') {
        fetch('/api/settings')
          .then(res => res.json())
          .then(data => {
            setPlatformSettings(data);
            if (data.whatsappNumber) setWhatsappNumber(data.whatsappNumber);
          })
          .catch(err => console.error(err));
      }
    }
  }, [isLoggedIn, userRole]);

  const handleSaveInvitationForm = async (e: FormEvent) => {
    e.preventDefault();
    setSaveMessage('');
    try {
      if (isCreatingNew) {
        const res = await fetch('/api/invitations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formRecord)
        });
        const data = await res.json();
        if (data.error) {
          setSaveMessage(`Hata: ${data.error}`);
          return;
        }
        setSaveMessage('Yeni davetiye başarıyla veritabanına kaydedildi!');
        setIsCreatingNew(false);
        setEditingSlug(formRecord.slug);
      } else {
        const res = await fetch(`/api/invitations/${editingSlug}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...formRecord,
            newSlug: formRecord.slug
          })
        });
        const data = await res.json();
        if (data.error) {
          setSaveMessage(`Hata: ${data.error}`);
          return;
        }
        setSaveMessage('Davetiye bilgileri güncellendi ve veritabanına senkronize edildi!');
        setEditingSlug(formRecord.slug);
      }

      fetchInvitations();
      setTimeout(() => setSaveMessage(''), 4000);
    } catch (err) {
      setSaveMessage('Kaydedilirken bir sunucu hatası oluştu.');
    }
  };

  const handleAdminSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaveMessage('');
    try {
      if (newUser.username && newUser.password) {
        await fetch('/api/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username: newUser.username, password: newUser.password, role: 'company' })
        });
        setNewUser({ username: '', password: '' });
      }

      await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: { whatsappNumber } })
      });

      setSaveMessage('Platform ayarları başarıyla kaydedildi!');
      setTimeout(() => setSaveMessage(''), 3000);
    } catch (err) {
      setSaveMessage('Ayarlar kaydedilirken bir hata oluştu.');
    }
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!captchaVerified) {
      setErrorMsg('Lütfen robot olmadığınızı doğrulayın.');
      return;
    }
    
    setIsLoading(true);
    setErrorMsg('');
    try {
      const response = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, loginType })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setIsLoggedIn(true);
        setUserRole(data.user.role);
        setActiveTab('invitations');
      } else {
        setErrorMsg(data.message || 'Geçersiz kullanıcı adı veya şifre');
      }
    } catch (err) {
      setErrorMsg('Giriş yapılırken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-brand-ivory flex flex-col items-center justify-center p-4">
        
        <div className="bg-white max-w-[440px] w-full rounded-[32px] shadow-sm border border-brand-gold/10 p-10 flex flex-col">
          
          {/* Toggle */}
          <div className="bg-brand-ivory/50 rounded-2xl p-1.5 flex mb-10 border border-brand-slate/5">
            <button 
              onClick={() => setLoginType('platform')}
              className={`flex-1 py-3 text-sm font-medium rounded-xl transition-all ${loginType === 'platform' ? 'bg-white text-brand-slate shadow-sm' : 'text-brand-slate/60 hover:text-brand-slate'}`}
            >
              Platform
            </button>
            <button 
              onClick={() => setLoginType('company')}
              className={`flex-1 py-3 text-sm font-medium rounded-xl transition-all ${loginType === 'company' ? 'bg-white text-brand-slate shadow-sm' : 'text-brand-slate/60 hover:text-brand-slate'}`}
            >
              Şirket girişi
            </button>
          </div>

          <div className="mb-10">
            <h1 className="font-serif text-[32px] text-brand-slate mb-4">
              {loginType === 'company' ? 'Şirket Girişi' : 'Platform Girişi'}
            </h1>
            <p className="text-sm text-brand-slate/80 font-light leading-relaxed">
              {loginType === 'company' 
                ? "Salon / organizasyon hesabınızla giriş yapın. Düğünlerinizi yönetin ve sabit QR'ı aktif düğüne bağlayın." 
                : "Düğün veya özel sünnet sayfası oluşturmak, şirketleri yönetmek ve panelleri yönetmek için giriş yap."}
            </p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-brand-slate mb-2">
                {loginType === 'company' ? 'Şirket kullanıcı adı' : 'Yönetici kullanıcı adı'}
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full bg-white border border-brand-slate/10 rounded-2xl px-5 py-4 focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold transition-all text-sm"
                placeholder="Kullanıcı adı"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-brand-slate mb-2">
                Şifre
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white border border-brand-slate/10 rounded-2xl px-5 py-4 focus:outline-none focus:ring-1 focus:ring-brand-gold focus:border-brand-gold transition-all text-sm"
                placeholder="Şifre"
              />
            </div>

            {/* reCAPTCHA mockup */}
            <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 sm:p-4 flex items-center justify-between shadow-sm">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setCaptchaVerified(!captchaVerified)}
                  className={`w-7 h-7 rounded border flex items-center justify-center transition-colors ${captchaVerified ? 'bg-green-500 border-green-500' : 'bg-white border-gray-300 hover:border-gray-400'}`}
                >
                  {captchaVerified && <Check className="w-5 h-5 text-white" />}
                </button>
                <span className="text-sm text-gray-700">Ben robot değilim</span>
              </div>
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center mb-1">
                  <span className="text-blue-500 text-[10px] font-bold rotate-45">↻</span>
                </div>
                <span className="text-[9px] text-gray-400 uppercase tracking-widest">reCAPTCHA</span>
                <span className="text-[8px] text-gray-400">Gizlilik - Şartlar</span>
              </div>
            </div>

            {errorMsg && (
              <div className="p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100">
                {errorMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-4 bg-[#C5A059] hover:bg-[#B6924D] text-white rounded-3xl font-medium transition-colors text-[15px] mt-4 disabled:opacity-70"
            >
              {isLoading ? 'Giriş Yapılıyor...' : (loginType === 'company' ? 'Şirket Paneline Gir' : 'Yönetim Paneline Gir')}
            </button>
            <div className="text-center text-xs text-brand-slate/50 mt-4 space-y-1">
              <p>Demo Admin: k: <strong>admin</strong> | ş: <strong>admin</strong></p>
              <p>Demo Şirket: k: <strong>misafir</strong> | ş: <strong>misafir</strong></p>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-brand-ivory pt-8 pb-24">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="bg-white rounded-3xl shadow-sm border border-brand-gold/10 overflow-hidden">
          
          {/* Admin Header */}
          <div className="bg-brand-slate text-white p-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <div>
              <h1 className="font-serif text-3xl mb-1 flex items-center gap-3">
                {userRole === 'admin' ? 'Platform Yönetimi' : 'Düğün Yönetimi'}
                {userRole === 'admin' && <span className="bg-brand-gold text-[10px] px-2 py-0.5 rounded-full uppercase tracking-wider font-bold">Admin</span>}
              </h1>
              <p className="text-white/60 font-light text-sm">
                {userRole === 'admin' ? 'Tüm düğünleri ve platform verilerini yönetin.' : 'dugun.polimersoft.com/davetiye/ayse-mert'}
              </p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => {
                  setIsLoggedIn(false);
                  setUserRole(null);
                  setUsername('');
                  setPassword('');
                }}
                className="px-4 py-2 bg-red-500/10 text-red-300 hover:bg-red-500/20 rounded-lg text-sm font-medium transition-colors"
              >
                Çıkış Yap
              </button>
              {userRole === 'company' && (
                <button className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-medium transition-colors flex items-center gap-2">
                  <Download className="w-4 h-4" /> Tüm Fotoğrafları İndir
                </button>
              )}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-gray-200 overflow-x-auto bg-gray-50/50">
            <button 
              onClick={() => setActiveTab('invitations')}
              className={`flex items-center gap-2 px-6 py-4 font-semibold text-sm transition-colors whitespace-nowrap ${activeTab === 'invitations' ? 'text-brand-gold border-b-2 border-brand-gold bg-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
            >
              <Sparkles className="w-4 h-4 text-brand-gold" /> Kişiye Özel Davetiye Düzenleyici
            </button>
            {userRole === 'company' && (
              <>
                <button 
                  onClick={() => setActiveTab('rsvps')}
                  className={`flex items-center gap-2 px-6 py-4 font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'rsvps' ? 'text-brand-gold border-b-2 border-brand-gold bg-white' : 'text-gray-500 hover:text-gray-800'}`}
                >
                  <Users className="w-4 h-4" /> Misafir Listesi (RSVP)
                </button>
                <button 
                  onClick={() => setActiveTab('wall')}
                  className={`flex items-center gap-2 px-6 py-4 font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'wall' ? 'text-brand-gold border-b-2 border-brand-gold bg-white' : 'text-gray-500 hover:text-gray-800'}`}
                >
                  <ImageIcon className="w-4 h-4" /> Anı Duvarı Moderasyonu
                </button>
              </>
            )}
            {userRole === 'admin' && (
              <button 
                onClick={() => setActiveTab('platform_stats')}
                className={`flex items-center gap-2 px-6 py-4 font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'platform_stats' ? 'text-brand-gold border-b-2 border-brand-gold bg-white' : 'text-gray-500 hover:text-gray-800'}`}
              >
                <Users className="w-4 h-4" /> Platform İstatistikleri
              </button>
            )}
            <button 
              onClick={() => setActiveTab('settings')}
              className={`flex items-center gap-2 px-6 py-4 font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'settings' ? 'text-brand-gold border-b-2 border-brand-gold bg-white' : 'text-gray-500 hover:text-gray-800'}`}
            >
              <Settings className="w-4 h-4" /> {userRole === 'admin' ? 'Genel Platform Ayarları' : 'Sistem Ayarları'}
            </button>
          </div>

          {/* Tab Content */}
          <div className="p-6 sm:p-8">

            {/* TAB 1: CUSTOMER INVITATIONS EDITOR */}
            {activeTab === 'invitations' && (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
                  <div>
                    <h3 className="font-serif text-2xl text-brand-slate flex items-center gap-2">
                      <Sparkles className="w-6 h-6 text-brand-gold" />
                      Müşteriye Özel Davetiye & Şablon Düzenleyici
                    </h3>
                    <p className="text-sm text-brand-slate/60 font-light mt-1">
                      Müşterinizin seçtiği şablonu, gelin/damat ve aile isimlerini, düğün/kına tarihlerini ve IBAN bilgilerini veritabanında düzenleyin ve senkronize edin.
                    </p>
                  </div>

                  <button
                    onClick={handleStartNewInvitation}
                    className="bg-brand-gold hover:bg-brand-gold-light text-white px-5 py-2.5 rounded-xl font-medium text-sm transition-all shadow-sm flex items-center justify-center gap-2 shrink-0"
                  >
                    <Plus className="w-4 h-4" /> Yeni Davetiye Oluştur
                  </button>
                </div>

                {saveMessage && (
                  <div className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium ${saveMessage.includes('Hata') ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}`}>
                    <Check className="w-5 h-5 shrink-0 text-emerald-600" />
                    <span>{saveMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* LEFT: INVITATIONS SELECTOR LIST */}
                  <div className="lg:col-span-4 bg-brand-ivory/50 rounded-2xl p-5 border border-brand-slate/10 space-y-4">
                    <h4 className="font-serif text-base text-brand-slate font-semibold flex items-center justify-between">
                      <span>Müşteri Davetiyeleri ({invitationsList.length})</span>
                      <button onClick={fetchInvitations} className="text-xs text-brand-gold hover:underline">Yenile</button>
                    </h4>

                    <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                      {invitationsList.map(inv => {
                        const isSelected = editingSlug === inv.slug && !isCreatingNew;
                        return (
                          <div
                            key={inv.slug}
                            onClick={() => selectInvitationForEdit(inv)}
                            className={`p-4 rounded-xl border transition-all cursor-pointer ${isSelected ? 'bg-white border-brand-gold shadow-md ring-2 ring-brand-gold/20' : 'bg-white/80 hover:bg-white border-brand-slate/10 hover:border-brand-gold/40'}`}
                          >
                            <div className="flex justify-between items-start gap-2 mb-1">
                              <h5 className="font-serif text-base font-bold text-brand-slate truncate">
                                {inv.brideName || 'Gelin'} & {inv.groomName || 'Damat'}
                              </h5>
                              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-brand-gold/15 text-brand-gold shrink-0">
                                {inv.templateId || 'gokyuzu'}
                              </span>
                            </div>

                            <p className="text-xs text-brand-slate/60 font-mono truncate mb-3">
                              dugun.polimersoft.com/davetiye/{inv.slug}
                            </p>

                            <div className="flex items-center justify-between pt-2 border-t border-gray-100 text-xs">
                              <span className="text-brand-slate/50">
                                {inv.weddingDate ? new Date(inv.weddingDate).toLocaleDateString('tr-TR') : 'Tarih belirtilmedi'}
                              </span>
                              <div className="flex items-center gap-2 text-brand-gold font-medium">
                                <Edit3 className="w-3.5 h-3.5" /> Düzenle
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {invitationsList.length === 0 && (
                        <div className="text-center py-8 text-brand-slate/50 text-xs italic">
                          Henüz kayıtlı davetiye bulunmuyor.
                        </div>
                      )}
                    </div>
                  </div>

                  {/* RIGHT: PERSONALIZED EDITING FORM */}
                  <div className="lg:col-span-8 bg-white rounded-2xl p-6 sm:p-8 border border-brand-slate/10 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4 mb-6">
                      <div>
                        <span className="text-xs font-bold text-brand-gold uppercase tracking-widest block mb-1">
                          {isCreatingNew ? 'Yeni Davetiye Ekleme' : 'Seçili Davetiye Düzenleme'}
                        </span>
                        <h4 className="font-serif text-2xl text-brand-slate">
                          {formRecord.brideName || 'Gelin'} & {formRecord.groomName || 'Damat'} Özel Ayarları
                        </h4>
                      </div>

                      {!isCreatingNew && (
                        <a
                          href={`/davetiye/${formRecord.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-gold bg-brand-gold/10 hover:bg-brand-gold/20 px-4 py-2 rounded-xl transition-colors shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" /> Davetiye Sayfasını Test Et ↗
                        </a>
                      )}
                    </div>

                    <form onSubmit={handleSaveInvitationForm} className="space-y-6">
                      
                      {/* CARD 1: ISIMLER VE AILELER */}
                      <div className="bg-brand-ivory/30 p-5 rounded-2xl border border-brand-slate/10 space-y-4">
                        <h5 className="font-serif text-base font-semibold text-brand-slate flex items-center gap-2 border-b border-brand-slate/10 pb-2">
                          <Heart className="w-4 h-4 text-brand-rose" /> 1. Gelin & Damat ve Aile Bilgileri
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Gelinin Adı</label>
                            <input
                              type="text"
                              required
                              value={formRecord.brideName}
                              onChange={e => setFormRecord({ ...formRecord, brideName: e.target.value })}
                              placeholder="Örn: Ayşe"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Damadın Adı</label>
                            <input
                              type="text"
                              required
                              value={formRecord.groomName}
                              onChange={e => setFormRecord({ ...formRecord, groomName: e.target.value })}
                              placeholder="Örn: Umut"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Gelinin Anne & Baba Adı</label>
                            <input
                              type="text"
                              value={formRecord.brideParents || ''}
                              onChange={e => setFormRecord({ ...formRecord, brideParents: e.target.value })}
                              placeholder="Örn: Fatma & Ali Yılmaz"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Damadın Anne & Baba Adı</label>
                            <input
                              type="text"
                              value={formRecord.groomParents || ''}
                              onChange={e => setFormRecord({ ...formRecord, groomParents: e.target.value })}
                              placeholder="Örn: Aysel & Hasan Demir"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* CARD 2: DÜĞÜN DETAYLARI */}
                      <div className="bg-brand-ivory/30 p-5 rounded-2xl border border-brand-slate/10 space-y-4">
                        <h5 className="font-serif text-base font-semibold text-brand-slate flex items-center gap-2 border-b border-brand-slate/10 pb-2">
                          <Calendar className="w-4 h-4 text-brand-gold" /> 2. Düğün Töreni Detayları
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Düğün Tarihi ve Saati</label>
                            <input
                              type="datetime-local"
                              value={formRecord.weddingDate}
                              onChange={e => setFormRecord({ ...formRecord, weddingDate: e.target.value })}
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Düğün Salonu / Mekan Adı & Adresi</label>
                            <input
                              type="text"
                              value={formRecord.location || ''}
                              onChange={e => setFormRecord({ ...formRecord, location: e.target.value })}
                              placeholder="Örn: Boğaz Garden Wedding, Beşiktaş / İstanbul"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* CARD 3: KINA GECESİ DETAYLARI */}
                      <div className="bg-brand-ivory/30 p-5 rounded-2xl border border-brand-slate/10 space-y-4">
                        <h5 className="font-serif text-base font-semibold text-brand-slate flex items-center gap-2 border-b border-brand-slate/10 pb-2">
                          <Sparkles className="w-4 h-4 text-rose-500" /> 3. Kına Gecesi Detayları
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Kına Tarihi & Saati</label>
                            <input
                              type="text"
                              value={formRecord.kinaDate || ''}
                              onChange={e => setFormRecord({ ...formRecord, kinaDate: e.target.value })}
                              placeholder="Örn: 14 Eylül 2026 - 19:00"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Kına Salonu & Adresi</label>
                            <input
                              type="text"
                              value={formRecord.kinaLocation || ''}
                              onChange={e => setFormRecord({ ...formRecord, kinaLocation: e.target.value })}
                              placeholder="Örn: Lale Sultan Kına Salonu, Beşiktaş"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* CARD 4: IBAN DETAYLARI */}
                      <div className="bg-brand-ivory/30 p-5 rounded-2xl border border-brand-slate/10 space-y-4">
                        <h5 className="font-serif text-base font-semibold text-brand-slate flex items-center gap-2 border-b border-brand-slate/10 pb-2">
                          <Landmark className="w-4 h-4 text-emerald-600" /> 4. Takı & Hediye Hesabı (IBAN)
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">IBAN Numarası</label>
                            <input
                              type="text"
                              value={formRecord.ibanNumber || ''}
                              onChange={e => setFormRecord({ ...formRecord, ibanNumber: e.target.value })}
                              placeholder="TR12 0006 2000 0000 0000 0000 00"
                              className="w-full bg-white font-mono border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Hesap Sahibi Adı</label>
                            <input
                              type="text"
                              value={formRecord.ibanHolder || ''}
                              onChange={e => setFormRecord({ ...formRecord, ibanHolder: e.target.value })}
                              placeholder="Örn: Umut Demir"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      {/* CARD 5: ŞABLON & BINDING AYARLARI */}
                      <div className="bg-brand-ivory/30 p-5 rounded-2xl border border-brand-slate/10 space-y-4">
                        <h5 className="font-serif text-base font-semibold text-brand-slate flex items-center gap-2 border-b border-brand-slate/10 pb-2">
                          <Settings className="w-4 h-4 text-brand-slate" /> 5. Şablon & Özel Link (Slug) Ayarları
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Seçili Şablon</label>
                            <select
                              value={formRecord.templateId || 'gokyuzu'}
                              onChange={e => setFormRecord({ ...formRecord, templateId: e.target.value })}
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            >
                              <option value="gokyuzu">Gökyüzü & Doğa (Referans Premium)</option>
                              <option value="klasik">Klasik Davetiye</option>
                              <option value="kus-civiltisi">Kuş Cıvıltısı</option>
                              <option value="cennet-bahcesi">Cennet Bahçesi</option>
                              <option value="bahar-dali">Bahar Dalı</option>
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Davetiye Özel Linki (Slug)</label>
                            <input
                              type="text"
                              required
                              value={formRecord.slug}
                              onChange={e => setFormRecord({ ...formRecord, slug: e.target.value })}
                              placeholder="Örn: umut-ayse"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm font-mono focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Albüm Giriş PIN Kodu</label>
                            <input
                              type="text"
                              value={formRecord.pin || '1234'}
                              onChange={e => setFormRecord({ ...formRecord, pin: e.target.value })}
                              placeholder="1234"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">Arka Plan Müzik URL</label>
                            <input
                              type="url"
                              value={formRecord.audioUrl || ''}
                              onChange={e => setFormRecord({ ...formRecord, audioUrl: e.target.value })}
                              placeholder="https://ornek.com/muzik.mp3"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 flex flex-col sm:flex-row items-center justify-end gap-3">
                        <button
                          type="submit"
                          className="w-full sm:w-auto bg-brand-slate hover:bg-brand-slate-light text-white px-8 py-3.5 rounded-xl font-medium text-sm transition-all shadow-md flex items-center justify-center gap-2"
                        >
                          <Check className="w-4 h-4 text-brand-gold" /> Veritabanına Kaydet & Senkronize Et
                        </button>
                      </div>

                    </form>
                  </div>

                </div>
              </div>
            )}

            {activeTab === 'platform_stats' && userRole === 'admin' && (
              <div>
                <h3 className="font-serif text-xl text-brand-slate mb-6">Platform İstatistikleri</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="border border-brand-slate/10 p-6 rounded-xl bg-brand-ivory/50">
                    <p className="text-sm font-bold text-brand-slate/50 uppercase tracking-wider mb-2">Aktif Düğünler</p>
                    <p className="text-3xl font-serif text-brand-slate">1,245</p>
                  </div>
                  <div className="border border-brand-slate/10 p-6 rounded-xl bg-brand-ivory/50">
                    <p className="text-sm font-bold text-brand-slate/50 uppercase tracking-wider mb-2">Toplanan Anı (Son 30 Gün)</p>
                    <p className="text-3xl font-serif text-brand-slate">45,892</p>
                  </div>
                  <div className="border border-brand-slate/10 p-6 rounded-xl bg-brand-ivory/50">
                    <p className="text-sm font-bold text-brand-slate/50 uppercase tracking-wider mb-2">Aktif Şirket (Organizasyon)</p>
                    <p className="text-3xl font-serif text-brand-slate">156</p>
                  </div>
                </div>
              </div>
            )}

            {(activeTab === 'rsvps' && userRole === 'company') && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-serif text-xl text-brand-slate">Onaylanan Katılımlar</h3>
                  <span className="bg-brand-sage/10 text-brand-sage px-3 py-1 rounded-full text-xs font-bold">Toplam: 145 Kişi</span>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-brand-slate/80">
                    <thead className="text-xs uppercase bg-brand-ivory text-brand-slate/60">
                      <tr>
                        <th className="px-4 py-3 rounded-tl-lg">İsim</th>
                        <th className="px-4 py-3">Kişi Sayısı</th>
                        <th className="px-4 py-3">Not</th>
                        <th className="px-4 py-3 rounded-tr-lg">Tarih</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="border-b border-brand-slate/5">
                        <td className="px-4 py-4 font-medium text-brand-slate">Ahmet Yılmaz</td>
                        <td className="px-4 py-4">2</td>
                        <td className="px-4 py-4 text-brand-slate/60">Vegan menü rica ediyoruz.</td>
                        <td className="px-4 py-4">Bugün</td>
                      </tr>
                      <tr className="border-b border-brand-slate/5">
                        <td className="px-4 py-4 font-medium text-brand-slate">Selin Kaya</td>
                        <td className="px-4 py-4">1</td>
                        <td className="px-4 py-4 text-brand-slate/60">-</td>
                        <td className="px-4 py-4">Dün</td>
                      </tr>
                      <tr className="bg-brand-rose/5">
                        <td className="px-4 py-4 font-medium text-brand-slate line-through">Mehmet Demir</td>
                        <td className="px-4 py-4">0 (Katılamıyor)</td>
                        <td className="px-4 py-4 text-brand-slate/60">Yurtdışında olacağım, mutluluklar.</td>
                        <td className="px-4 py-4">3 gün önce</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {(activeTab === 'wall' && userRole === 'company') && (
              <div>
                <h3 className="font-serif text-xl mb-6 text-brand-slate">Gelen Anılar</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                  {memoryWallPosts.map(post => (
                    <div key={post.id} className="border border-brand-slate/10 rounded-lg overflow-hidden group">
                      {post.type === 'image' ? (
                        <div className="aspect-square bg-brand-ivory">
                          <img src={post.content} alt="" className="w-full h-full object-cover" />
                        </div>
                      ) : (
                        <div className="aspect-square bg-brand-ivory p-4 flex items-center justify-center text-center text-sm italic text-brand-slate">
                          "{post.content}"
                        </div>
                      )}
                      <div className="p-3 bg-white flex justify-between items-center">
                        <span className="text-xs font-medium truncate pr-2 text-brand-slate">{post.guestName}</span>
                        <button className="text-brand-rose hover:text-red-600 p-1 transition-colors" title="Sil">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="max-w-xl">
                <h3 className="font-serif text-xl mb-6 text-brand-slate">{userRole === 'admin' ? 'Genel Platform Ayarları' : 'Davetiye Ayarları'}</h3>
                {saveMessage && <div className="mb-4 p-3 bg-green-50 text-green-700 rounded border border-green-200">{saveMessage}</div>}
                {userRole === 'admin' ? (
                  <form className="space-y-8" onSubmit={handleAdminSave}>
                    
                    <div className="bg-white p-6 rounded-xl border border-brand-slate/10 shadow-sm">
                      <h4 className="font-serif text-lg text-brand-gold mb-4 border-b pb-2">Genel Platform Ayarları</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-slate/70 mb-1">WhatsApp Destek Hattı (Örn: +90555...)</label>
                          <input type="text" value={whatsappNumber} onChange={e => setWhatsappNumber(e.target.value)} placeholder="+90..." className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                        </div>
                      </div>
                    </div>
                    
                    <div className="bg-white p-6 rounded-xl border border-brand-slate/10 shadow-sm">
                      <h4 className="font-serif text-lg text-brand-gold mb-4 border-b pb-2">Yeni Kullanıcı Tanımla</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-slate/70 mb-1">Kullanıcı Adı</label>
                          <input type="text" value={newUser.username} onChange={e => setNewUser({...newUser, username: e.target.value})} placeholder="Kullanıcı Adı" className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-slate/70 mb-1">Geçici Şifre</label>
                          <input type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} placeholder="Geçici Şifre" className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                        </div>
                      </div>
                    </div>

                    <div className="bg-white p-6 rounded-xl border border-brand-slate/10 shadow-sm">
                      <h4 className="font-serif text-lg text-brand-gold mb-4 border-b pb-2">Kullanıcı Siparişi & Davetiye Ayarları (Düzenleme)</h4>
                      <div className="space-y-4">
                        <div>
                          <label className="block text-sm font-medium text-brand-slate/70 mb-1">Davetiye Linki (Slug)</label>
                          <div className="flex items-center">
                            <span className="bg-gray-100 border border-brand-slate/10 border-r-0 rounded-l-lg px-3 py-2 text-sm text-gray-500">dugun.polimersoft.com/davetiye/</span>
                            <input type="text" value={invitationSettings.slug} onChange={e => setInvitationSettings({...invitationSettings, slug: e.target.value})} className="flex-1 border-brand-slate/10 rounded-r-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                          </div>
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-slate/70 mb-1">Albüm Giriş PIN Kodu</label>
                          <input type="text" value={invitationSettings.pin} onChange={e => setInvitationSettings({...invitationSettings, pin: e.target.value})} maxLength={10} className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                        </div>
                        <div>
                          <label className="block text-sm font-medium text-brand-slate/70 mb-1">Arka Plan Sesi (Audio URL)</label>
                          <input type="url" value={invitationSettings.audioUrl} onChange={e => setInvitationSettings({...invitationSettings, audioUrl: e.target.value})} placeholder="https://ornek.com/muzik.mp3" className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                        </div>
                      </div>
                    </div>
                    <button type="submit" className="bg-brand-slate hover:bg-brand-slate-light text-white px-8 py-3 rounded-lg font-medium transition-colors w-full">Tüm Ayarları Kaydet</button>
                  </form>
                ) : (
                  <form className="space-y-6">
                    <div>
                      <label className="block text-sm font-medium text-brand-slate/70 mb-1">Gelin ve Damat İsimleri</label>
                      <input type="text" defaultValue="Ayşe & Mert" className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-slate/70 mb-1">Düğün Tarihi</label>
                      <input type="datetime-local" className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-slate/70 mb-1">Mekan Adresi (Google Maps Linki)</label>
                      <input type="url" defaultValue="https://maps.google.com/..." className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-slate/70 mb-1">Albüm Giriş PIN Kodu</label>
                      <input type="text" defaultValue="1234" maxLength={10} className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-brand-slate/70 mb-1">Arka Plan Sesi (Audio URL)</label>
                      <input type="url" placeholder="https://ornek.com/muzik.mp3" className="w-full border-brand-slate/10 rounded-lg shadow-sm focus:border-brand-gold focus:ring-brand-gold bg-brand-ivory px-4 py-2" />
                    </div>
                    <button type="button" className="bg-brand-slate hover:bg-brand-slate-light text-white px-6 py-2 rounded-lg font-medium transition-colors">Kaydet</button>
                  </form>
                )}
              </div>
            )}

          </div>
        </div>

      </div>
    </div>
  );
}
