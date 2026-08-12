import { useState, useEffect, type FormEvent } from "react";
import { Users, Image as ImageIcon, Settings, Download, Trash2, Lock, Check, Edit3, Plus, ExternalLink, Sparkles, Heart, FileText, Landmark, Calendar, MapPin, Music, Printer, QrCode, RefreshCw, CheckSquare, Square, DownloadCloud } from "lucide-react";
import JSZip from "jszip";
import { extractDriveId, formatAudioUrl, formatMediaUrl } from "../lib/utils";
import { handCardModels } from "../data/handCardModels";
import { HandCardPrintModal } from "../components/HandCardPrintModal";
import { googleSignIn, getAccessToken, initAuth } from "../lib/firebase";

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
  handCardModelId?: string;
  qrTargetUrl?: string;
  pin?: string;
  audioUrl?: string;
  openingVideoUrl?: string;
  heroPhotoUrl?: string;
  galleryUrls?: string;
  email?: string;
  driveFolderUrl?: string;
}

export function Admin() {
  const [activeTab, setActiveTab] = useState<'invitations' | 'users' | 'rsvps' | 'wall' | 'settings' | 'platform_stats'>(() => (localStorage.getItem('adminActiveTab') as any) || 'invitations');
  const [isLoggedIn, setIsLoggedIn] = useState(() => localStorage.getItem('adminLoggedIn') === 'true');
  const [userRole, setUserRole] = useState<'admin' | 'company' | 'couple' | null>(() => localStorage.getItem('adminRole') as any || null);
  const [rsvpList, setRsvpList] = useState<any[]>([]);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [captchaVerified, setCaptchaVerified] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [platformSettings, setPlatformSettings] = useState<Record<string, string>>({});
  
  // User Management & Platform Stats State
  const [usersList, setUsersList] = useState<any[]>([]);
  const [userAssignedSlug, setUserAssignedSlug] = useState<string>('');
  const [newUserForm, setNewUserForm] = useState({ username: '', password: '', role: 'couple', assignedSlug: '' });
  const [adminPassForm, setAdminPassForm] = useState({ newPassword: '', confirmPassword: '' });
  const [platformStats, setPlatformStats] = useState<any>({
    totalWeddings: 0,
    totalRsvpEntries: 0,
    totalGuests: 0,
    attendingGuests: 0,
    declinedGuests: 0,
    totalPosts: 0,
    totalUsers: 0,
    totalOrders: 0
  });

  // Platform Settings State
  const [whatsappNumber, setWhatsappNumber] = useState('05435073342');
  const [newUser, setNewUser] = useState({ username: '', password: '' });
  const [saveMessage, setSaveMessage] = useState('');

  // Invitations List State
  const [invitationsList, setInvitationsList] = useState<InvitationRecord[]>([]);
  const [editingSlug, setEditingSlug] = useState<string | null>(() => localStorage.getItem('adminEditingSlug') || null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [adminWallPosts, setAdminWallPosts] = useState<any[]>([]);

  const [isSyncing, setIsSyncing] = useState(false);

  
  useEffect(() => {
    localStorage.setItem('adminActiveTab', activeTab);
  }, [activeTab]);

  useEffect(() => {
    if (editingSlug) {
      localStorage.setItem('adminEditingSlug', editingSlug);
    } else {
      localStorage.removeItem('adminEditingSlug');
    }
  }, [editingSlug]);

  const fetchUsers = () => {
    fetch('/api/users')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) setUsersList(data);
      })
      .catch(() => {});
  };

  const fetchPlatformStats = () => {
    fetch('/api/admin/stats')
      .then(res => res.json())
      .then(data => {
        if (data && !data.error) setPlatformStats(data);
      })
      .catch(() => {});
  };

  const handleCreateUser = async (e: FormEvent) => {
    e.preventDefault();
    if (!newUserForm.username || !newUserForm.password) {
      alert('Lütfen kullanıcı adı ve şifre girin.');
      return;
    }
    try {
      const res = await fetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newUserForm)
      });
      const data = await res.json();
      if (data.error) {
        alert('Hata: ' + data.error);
      } else {
        alert('Kullanıcı başarıyla kaydedildi!');
        setNewUserForm({ username: '', password: '', role: 'couple', assignedSlug: '' });
        fetchUsers();
        fetchPlatformStats();
      }
    } catch (err) {
      alert('Kullanıcı oluşturulurken bir hata oluştu.');
    }
  };

  const handleUpdateUserPassword = async (userId: number, newPass: string) => {
    if (!newPass) return;
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: newPass })
      });
      const data = await res.json();
      if (data.error) {
        alert('Hata: ' + data.error);
      } else {
        alert('Şifre başarıyla güncellendi!');
        fetchUsers();
      }
    } catch (err) {
      alert('Şifre güncellenirken bir hata oluştu.');
    }
  };

  const handleUpdateUserSlug = async (userId: number, newSlug: string) => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignedSlug: newSlug })
      });
      const data = await res.json();
      if (data.error) {
        alert('Hata: ' + data.error);
      } else {
        alert('Davetiye linki başarıyla atandı!');
        fetchUsers();
      }
    } catch (err) {
      alert('Link atanırken bir hata oluştu.');
    }
  };

  const handleDeleteUser = async (userId: number, uname: string) => {
    if (!confirm(`"${uname}" kullanıcısını silmek istediğinize emin misiniz?`)) return;
    try {
      const res = await fetch(`/api/users/${userId}`, { method: 'DELETE' });
      if (res.ok) {
        alert('Kullanıcı silindi.');
        fetchUsers();
        fetchPlatformStats();
      }
    } catch (err) {
      alert('Kullanıcı silinirken bir hata oluştu.');
    }
  };

  const handleChangeAdminPassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!adminPassForm.newPassword) {
      alert('Lütfen yeni şifre giriniz.');
      return;
    }
    if (adminPassForm.newPassword !== adminPassForm.confirmPassword) {
      alert('Şifreler uyuşmuyor.');
      return;
    }
    const adminUser = usersList.find(u => u.username === username) || usersList.find(u => u.role === 'admin');
    if (!adminUser) {
      alert('Admin hesabı bulunamadı.');
      return;
    }
    try {
      const res = await fetch(`/api/users/${adminUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: adminPassForm.newPassword })
      });
      const data = await res.json();
      if (data.error) {
        alert('Hata: ' + data.error);
      } else {
        alert('Admin şifreniz başarıyla güncellendi!');
        setPassword(adminPassForm.newPassword);
        setAdminPassForm({ newPassword: '', confirmPassword: '' });
        fetchUsers();
      }
    } catch (err) {
      alert('Şifre güncellenirken bir hata oluştu.');
    }
  };

  useEffect(() => {
    initAuth();
  }, []);

  const handleSyncToDrive = async () => {
    try {
      setIsSyncing(true);
      let token = await getAccessToken();
      if (!token) {
        const res = await googleSignIn();
        if (res?.accessToken) {
          token = res.accessToken;
        } else {
          throw new Error('Google Sign In başarısız.');
        }
      }

      const response = await fetch('/api/drive/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ weddingSlug: formRecord.slug })
      });

      const data = await response.json();
      if (data.success) {
        alert(`Başarılı! ${data.syncedCount} dosya Google Drive'a yüklendi.`);
        fetchWallPosts(); // Refresh list to get new drive URLs
      } else {
        alert('Hata: ' + data.error);
      }
    } catch (err: any) {
      alert('Senkronizasyon hatası: ' + err.message);
    } finally {
      setIsSyncing(false);
    }
  };

  const fetchWallPosts = (slugToFetch?: string) => {
    const targetSlug = slugToFetch || formRecord.slug || 'umut-ayse';
    fetch(`/api/posts/${targetSlug}`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        if (Array.isArray(data)) {
          setAdminWallPosts(data);
        } else {
          setAdminWallPosts([]);
        }
      })
      .catch(() => {
        setAdminWallPosts([]);
      });
  };

  const [deleteConfirmId, setDeleteConfirmId] = useState<number | string | null>(null);
  const [isDeletingAdmin, setIsDeletingAdmin] = useState(false);
  const [batchDeleteConfirm, setBatchDeleteConfirm] = useState(false);

  const confirmDeletePost = async () => {
    if (!deleteConfirmId) return;
    setIsDeletingAdmin(true);
    let token: string | null = null;
    try {
      token = await getAccessToken().catch(() => null);
    } catch (e) {
      console.warn("Could not get auth token", e);
    }

    try {
      const response = await fetch(`/api/posts/${deleteConfirmId}`, { 
        method: 'DELETE',
        headers: token ? {
          'Authorization': `Bearer ${token}`
        } : {}
      });
      if (response.ok) {
        setAdminWallPosts(prev => prev.filter(p => String(p.id) !== String(deleteConfirmId)));
        setSelectedPostIds(prev => prev.filter(item => String(item) !== String(deleteConfirmId)));
      } else {
        const errData = await response.json().catch(() => null);
        alert('Silme sırasında hata oluştu: ' + (errData?.error || 'Bilinmeyen hata'));
      }
    } catch (err: any) {
      console.error(err);
      alert('Silme işlemi başarısız oldu: ' + (err.message || 'Sunucu hatası'));
    } finally {
      setIsDeletingAdmin(false);
      setDeleteConfirmId(null);
    }
  };

  const handleDeletePost = (id: number | string) => {
    setDeleteConfirmId(id);
  };

  // Batch selection & Download State
  const [selectedPostIds, setSelectedPostIds] = useState<(number | string)[]>([]);
  const [isDownloadingZip, setIsDownloadingZip] = useState(false);

  const toggleSelectPost = (id: number | string) => {
    setSelectedPostIds(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const selectAllPosts = () => {
    if (selectedPostIds.length === adminWallPosts.length) {
      setSelectedPostIds([]);
    } else {
      setSelectedPostIds(adminWallPosts.map(p => p.id));
    }
  };

  const confirmBatchDelete = async () => {
    if (selectedPostIds.length === 0) return;
    setIsDeletingAdmin(true);
    let token: string | null = null;
    try {
      token = await getAccessToken().catch(() => null);
    } catch (e) {
      console.warn("Could not get auth token", e);
    }

    try {
      const response = await fetch('/api/posts/batch-delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ ids: selectedPostIds })
      });

      if (response.ok) {
        alert(`${selectedPostIds.length} adet medya kalıcı olarak silindi.`);
        const selectedStrIds = selectedPostIds.map(String);
        setAdminWallPosts(prev => prev.filter(p => !selectedStrIds.includes(String(p.id))));
        setSelectedPostIds([]);
      } else {
        const errData = await response.json().catch(() => null);
        alert('Toplu silme hatası: ' + (errData?.error || 'Bilinmeyen hata'));
      }
    } catch (err: any) {
      alert('Toplu silme gerçekleştirilirken bir sorun oluştu: ' + (err.message || 'Sunucu hatası'));
    } finally {
      setIsDeletingAdmin(false);
      setBatchDeleteConfirm(false);
    }
  };

  const handleBatchDelete = () => {
    if (selectedPostIds.length === 0) {
      alert('Lütfen silinecek en az bir medya öğesi seçiniz.');
      return;
    }
    setBatchDeleteConfirm(true);
  };

  const handleDownloadSingleMedia = async (post: any) => {
    try {
      const url = formatMediaUrl(post.content);
      const isVideo = post.type === 'video' || (post.content && post.content.includes('video'));
      const ext = isVideo ? 'mp4' : 'jpg';
      const cleanName = (post.guestName || 'misafir').replace(/[^a-zA-Z0-9_\-]/g, '_');
      
      const resp = await fetch(url);
      const blob = await resp.blob();
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `ani_${cleanName}_${post.id}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (err) {
      alert('Medya indirilirken bir hata oluştu.');
    }
  };

  const handleBatchDownloadZip = async () => {
    const postsToDownload = selectedPostIds.length > 0 
      ? adminWallPosts.filter(p => selectedPostIds.includes(p.id))
      : adminWallPosts;

    if (postsToDownload.length === 0) {
      alert('İndirilecek fotoğraf/video bulunamadı.');
      return;
    }

    setIsDownloadingZip(true);
    try {
      const zip = new JSZip();
      const folder = zip.folder("dugun_ani_fotograflari");

      for (let i = 0; i < postsToDownload.length; i++) {
        const post = postsToDownload[i];
        const mediaUrl = formatMediaUrl(post.content);
        try {
          let blob: Blob;
          if (post.content && post.content.startsWith('data:')) {
            const parts = post.content.split(';');
            const mime = parts[0].split(':')[1];
            const base64Data = atob(parts[1].split(',')[1]);
            const arrayBuffer = new Uint8Array(base64Data.length);
            for (let j = 0; j < base64Data.length; j++) {
              arrayBuffer[j] = base64Data.charCodeAt(j);
            }
            blob = new Blob([arrayBuffer], { type: mime });
          } else {
            const resp = await fetch(mediaUrl);
            blob = await resp.blob();
          }

          const isVideo = post.type === 'video' || (post.content && post.content.includes('video')) || blob.type.includes('video');
          const ext = isVideo ? 'mp4' : (blob.type.includes('png') ? 'png' : 'jpg');
          const guest = (post.guestName || 'misafir').replace(/[^a-zA-Z0-9_\-]/g, '_');
          const fileName = `${i + 1}_${guest}_${post.id}.${ext}`;
          folder?.file(fileName, blob);
        } catch (e) {
          console.error(`Medya #${post.id} zip klasörüne eklenemedi:`, e);
        }
      }

      const content = await zip.generateAsync({ type: 'blob' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(content);
      const slugName = formRecord.slug || 'dugun';
      link.download = `${slugName}_ani_fotograflari.zip`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(link.href);
    } catch (err) {
      alert('ZIP arşivi oluşturulurken hata: ' + (err as Error).message);
    } finally {
      setIsDownloadingZip(false);
    }
  };

  // Form State for editing/creating invitation
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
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
    handCardModelId: 'bahce-sage',
    qrTargetUrl: 'https://dugun.polimersoft.com/ani-duvari/umut-ayse',
    pin: '1234',
    audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=wedding-piano-113527.mp3',
    driveFolderUrl: 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link'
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

  const fetchRsvps = (slugToFetch?: string) => {
    const target = slugToFetch || editingSlug || formRecord.slug || 'umut-ayse';
    fetch(`/api/rsvp/${target}`)
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        if (Array.isArray(data)) setRsvpList(data);
      })
      .catch(() => {});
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
      audioUrl: item.audioUrl || '',
      openingVideoUrl: item.openingVideoUrl || '',
      heroPhotoUrl: item.heroPhotoUrl || '',
      galleryUrls: item.galleryUrls || '',
      email: item.email || '',
      driveFolderUrl: item.driveFolderUrl || 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link'
    });

    fetchRsvps(item.slug);
    fetchWallPosts(item.slug);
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
      audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=wedding-piano-113527.mp3',
      openingVideoUrl: '',
      heroPhotoUrl: '',
      galleryUrls: '',
      email: ''
    });
  };

  useEffect(() => {
    if (isLoggedIn) {
      fetchInvitations();
      fetchWallPosts();

      if (userRole === 'admin') {
        fetchUsers();
        fetchPlatformStats();
        fetch('/api/settings')
          .then(res => res.json())
          .then(data => {
            setPlatformSettings(data);
            if (data.whatsappNumber) setWhatsappNumber(data.whatsappNumber);
          })
          .catch(err => console.error(err));
      }
      
      if (userRole === 'couple' && editingSlug) {
        fetch(`/api/invitations/${editingSlug}`)
          .then(res => res.json())
          .then(inv => {
            if (inv && inv.slug) selectInvitationForEdit(inv);
          }).catch(() => {});
        fetchRsvps(editingSlug);
      }
    }
  }, [isLoggedIn, userRole, activeTab, editingSlug]);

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
        body: JSON.stringify({ username, password })
      });
      
      const data = await response.json().catch(() => ({ success: false, message: 'Sunucu yanıtı okunamadı' }));
      
      if (data.success) {
        setIsLoggedIn(true);
        setUserRole(data.user.role);
        localStorage.setItem('adminLoggedIn', 'true');
        localStorage.setItem('adminRole', data.user.role);

        if (data.user.role === 'couple') {
          setActiveTab('rsvps');
          setEditingSlug(data.user.slug);
          fetch(`/api/invitations/${data.user.slug}`)
            .then(res => res.json())
            .then(inv => {
              if (inv && inv.slug) selectInvitationForEdit(inv);
            }).catch(() => {});
          fetchRsvps(data.user.slug);
        } else {
          setActiveTab(data.user.role === 'admin' ? 'invitations' : 'wall');
        }
      } else {
        setErrorMsg(data.error || data.message || 'Geçersiz kullanıcı adı veya şifre');
      }
    } catch (err: any) {
      setErrorMsg('Sunucu/Veritabanı bağlantı hatası: ' + (err?.message || 'Sunucuya ulaşılamıyor'));
    } finally {
      setIsLoading(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-brand-ivory flex flex-col items-center justify-center p-4">
        
        <div className="bg-white max-w-[440px] w-full rounded-[32px] shadow-sm border border-brand-gold/10 p-10 flex flex-col">
          
          <div className="mb-10 text-center">
            <h1 className="font-serif text-[32px] text-brand-slate mb-3">
              Yönetim Paneli Girişi
            </h1>
            <p className="text-sm text-brand-slate/80 font-light leading-relaxed">
              Düğün davetiyelerini yönetmek, yeni davetiyeler oluşturmak ve sistem ayarlarını düzenlemek için giriş yapın.
            </p>
          </div>
          
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-brand-slate mb-2">
                Kullanıcı Adı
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
              {isLoading ? 'Giriş Yapılıyor...' : 'Yönetim Paneline Gir'}
            </button>
            <div className="text-center text-xs text-brand-slate/50 mt-4 space-y-1">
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
                {userRole === 'admin' ? 'Tüm düğünleri, kullanıcı hesaplarını ve platform verilerini yönetin.' : `dugun.polimersoft.com/davetiye/${userAssignedSlug || editingSlug || formRecord.slug}`}
              </p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => {
                  setIsLoggedIn(false);
                  setUserRole(null);
                  setUsername('');
                  setPassword('');
                  setActiveTab('invitations');
                  setEditingSlug(null);
                  localStorage.removeItem('adminLoggedIn');
                  localStorage.removeItem('adminRole');
                  localStorage.removeItem('adminActiveTab');
                  localStorage.removeItem('adminEditingSlug');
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
            {(userRole === 'admin' || userRole === 'couple') && (
              <button 
                onClick={() => setActiveTab('invitations')}
                className={`flex items-center gap-2 px-6 py-4 font-semibold text-sm transition-colors whitespace-nowrap ${activeTab === 'invitations' ? 'text-brand-gold border-b-2 border-brand-gold bg-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
              >
                <Sparkles className="w-4 h-4 text-brand-gold" /> {userRole === 'couple' ? 'Davetiye Görsel & Bilgi Düzenleyici' : 'Kişiye Özel Davetiye Düzenleyici'}
              </button>
            )}
            {userRole === 'admin' && (
              <button 
                onClick={() => setActiveTab('users')}
                className={`flex items-center gap-2 px-6 py-4 font-semibold text-sm transition-colors whitespace-nowrap ${activeTab === 'users' ? 'text-brand-gold border-b-2 border-brand-gold bg-white shadow-xs' : 'text-gray-600 hover:text-gray-900'}`}
              >
                <Users className="w-4 h-4 text-brand-gold" /> Kullanıcı Yönetimi & Link Atama
              </button>
            )}
            {(userRole === 'company' || userRole === 'admin' || userRole === 'couple') && (
              <>
                <button 
                  onClick={() => setActiveTab('rsvps')}
                  className={`flex items-center gap-2 px-6 py-4 font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'rsvps' ? 'text-brand-gold border-b-2 border-brand-gold bg-white' : 'text-gray-500 hover:text-gray-800'}`}
                >
                  <FileText className="w-4 h-4" /> Misafir Listesi (RSVP / Katılımlar)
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
                <Landmark className="w-4 h-4" /> Platform İstatistikleri
              </button>
            )}
            {userRole === 'admin' && (
              <button 
                onClick={() => setActiveTab('settings')}
                className={`flex items-center gap-2 px-6 py-4 font-medium text-sm transition-colors whitespace-nowrap ${activeTab === 'settings' ? 'text-brand-gold border-b-2 border-brand-gold bg-white' : 'text-gray-500 hover:text-gray-800'}`}
              >
                <Settings className="w-4 h-4" /> Genel Platform Ayarları
              </button>
            )}
          </div>

          {/* Tab Content */}
          <div className="p-6 sm:p-8">

            {/* TAB 1: CUSTOMER INVITATIONS EDITOR */}
            {activeTab === 'invitations' && (userRole === 'admin' || userRole === 'couple') && (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-200 pb-5">
                  <div>
                    <h3 className="font-serif text-2xl text-brand-slate flex items-center gap-2">
                      <Sparkles className="w-6 h-6 text-brand-gold" />
                      {userRole === 'couple' ? 'Davetiye Bilgileri & Görsel Ayarlarınız' : 'Müşteriye Özel Davetiye & Şablon Düzenleyici'}
                    </h3>
                    <p className="text-sm text-brand-slate/60 font-light mt-1">
                      {userRole === 'couple' ? 'Davetiyenizde görünecek gelin/damat isimleri, düğün/kına detayları, Google Drive fotoğrafları ve müzik tercihinizi düzenleyebilirsiniz.' : 'Müşterinizin seçtiği şablonu, gelin/damat ve aile isimlerini, düğün/kına tarihlerini ve IBAN bilgilerini veritabanında düzenleyin ve senkronize edin.'}
                    </p>
                  </div>

                  {userRole === 'admin' && (
                    <button
                      onClick={handleStartNewInvitation}
                      className="bg-brand-gold hover:bg-brand-gold-light text-white px-5 py-2.5 rounded-xl font-medium text-sm transition-all shadow-sm flex items-center justify-center gap-2 shrink-0"
                    >
                      <Plus className="w-4 h-4" /> Yeni Davetiye Oluştur
                    </button>
                  )}
                </div>

                {saveMessage && (
                  <div className={`p-4 rounded-xl border flex items-center gap-3 text-sm font-medium ${saveMessage.includes('Hata') ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-emerald-50 text-emerald-800 border-emerald-200'}`}>
                    <Check className="w-5 h-5 shrink-0 text-emerald-600" />
                    <span>{saveMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* LEFT: INVITATIONS SELECTOR LIST (ONLY FOR ADMIN) */}
                  {userRole === 'admin' && (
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
                  )}

                  {/* RIGHT: PERSONALIZED EDITING FORM */}
                  <div className={`${userRole === 'admin' ? 'lg:col-span-8' : 'lg:col-span-12'} bg-white rounded-2xl p-6 sm:p-8 border border-brand-slate/10 shadow-sm`}>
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
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-brand-slate/10 pb-2">
                          <h5 className="font-serif text-base font-semibold text-brand-slate flex items-center gap-2">
                            <Landmark className="w-4 h-4 text-emerald-600" /> 4. Takı & Hediye Hesabı (IBAN)
                          </h5>

                          <label className="inline-flex items-center gap-2 cursor-pointer bg-white px-3 py-1.5 rounded-lg border border-brand-slate/15 text-xs font-semibold text-brand-slate shadow-2xs hover:border-brand-gold transition-colors">
                            <input
                              type="checkbox"
                              checked={Boolean(formRecord.ibanNumber && formRecord.ibanNumber.trim().length > 0)}
                              onChange={e => {
                                if (!e.target.checked) {
                                  setFormRecord({ ...formRecord, ibanNumber: '', ibanHolder: '' });
                                } else {
                                  setFormRecord({ 
                                    ...formRecord, 
                                    ibanNumber: 'TR12 0006 2000 0000 0000 0000 00',
                                    ibanHolder: `${formRecord.brideName || 'Gelin'} & ${formRecord.groomName || 'Damat'}`
                                  });
                                }
                              }}
                              className="w-4 h-4 text-brand-gold rounded border-gray-300 focus:ring-brand-gold"
                            />
                            <span>IBAN / Takı Hesabını Davetiyede Göster</span>
                          </label>
                        </div>

                        {formRecord.ibanNumber && formRecord.ibanNumber.trim().length > 0 ? (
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
                        ) : (
                          <div className="bg-amber-50/80 text-amber-900 border border-amber-200 p-4 rounded-xl text-xs flex items-center gap-3">
                            <Sparkles className="w-5 h-5 text-amber-600 shrink-0" />
                            <div>
                              <strong className="font-bold block mb-0.5">IBAN Bilgisi Gizlendi (Pasif)</strong>
                              Bu müşteri için davetiye sayfasında IBAN / Takı hesabı bölümü gösterilmeyecektir. Tekrar aktif etmek için yukarıdaki kutucuğu işaretleyebilirsiniz.
                            </div>
                          </div>
                        )}
                      </div>

                      {/* CARD 5: ŞABLON & MEDYA AYARLARI */}
                      <div className="bg-brand-ivory/30 p-5 rounded-2xl border border-brand-slate/10 space-y-4">
                        <h5 className="font-serif text-base font-semibold text-brand-slate flex items-center justify-between border-b border-brand-slate/10 pb-2">
                          <span className="flex items-center gap-2">
                            <Settings className="w-4 h-4 text-brand-slate" /> 5. Şablon, Müzik & Medya Ayarları
                          </span>
                          <span className="text-xs text-brand-gold font-bold bg-brand-gold/10 px-2.5 py-0.5 rounded-full border border-brand-gold/20">
                            Yönetici Düzenleme Modu
                          </span>
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* TEMPLATE SELECTION */}
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Müşteriye Atanan Davetiye Şablonu
                            </label>
                            <select
                              value={formRecord.templateId || 'gokyuzu'}
                              onChange={e => setFormRecord({ ...formRecord, templateId: e.target.value })}
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm font-semibold text-brand-slate focus:border-brand-gold focus:outline-none"
                            >
                              <option value="gokyuzu">🌿 Gökyüzü & Doğa (Doğal Zarafet - Referans Premium)</option>
                              <option value="klasik">👑 Klasik Zarafet (Monogram & Krem Altın)</option>
                              <option value="kus-civiltisi">🌸 Kuş Cıvıltısı (Çiçek Bahçesi & Pastel)</option>
                              <option value="cennet-bahcesi">🍃 Cennet Bahçesi (Botaniki Yeşil & Taze Rose)</option>
                              <option value="bahar-dali">🌹 Bahar Dalı (Romantik Gül & Soft Pembe)</option>
                              <option value="derin-ruya">✨ Derin Rüya (Lüks Bordo & Gece Işıltısı)</option>
                            </select>
                            <p className="text-[11px] text-brand-slate/60 mt-1">
                              * Seçtiğiniz şablon müşteri linkinde anında aktif olur.
                            </p>
                          </div>

                          {/* SLUG */}
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Davetiye Özel Linki (Slug)
                            </label>
                            <input
                              type="text"
                              required
                              value={formRecord.slug}
                              onChange={e => setFormRecord({ ...formRecord, slug: e.target.value })}
                              placeholder="Örn: umut-ayse"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm font-mono focus:border-brand-gold focus:outline-none"
                            />
                            <p className="text-[11px] text-brand-slate/60 mt-1">
                              Adres: dugun.polimersoft.com/davetiye/{formRecord.slug}
                            </p>
                          </div>

                          {/* ALBUM PIN */}
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Albüm Giriş PIN Kodu
                            </label>
                            <input
                              type="text"
                              value={formRecord.pin || '1234'}
                              onChange={e => setFormRecord({ ...formRecord, pin: e.target.value })}
                              placeholder="1234"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          {/* OPENING VIDEO URL */}
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Açılış Videosu URL (Opsiyonel Zarf Videosu)
                            </label>
                            <input
                              type="url"
                              value={formRecord.openingVideoUrl || ''}
                              onChange={e => setFormRecord({ ...formRecord, openingVideoUrl: e.target.value })}
                              placeholder="https://drive.google.com/file/d/... VEYA https://ornek.com/video.mp4"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                            <p className="text-[11px] text-brand-slate/60 mt-1">
                              Doldurulursa zarf açılmadan önce ilk bu video gösterilir.
                            </p>
                          </div>

                          {/* BACKGROUND MUSIC URL WITH PRESETS */}
                          <div className="sm:col-span-2 bg-white/70 p-4 rounded-xl border border-brand-slate/10 space-y-2">
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider flex items-center justify-between">
                              <span className="flex items-center gap-1.5">
                                <Music className="w-4 h-4 text-brand-gold" /> Arka Plan Müzik URL (MP3 veya Google Drive Linki)
                              </span>
                              <span className="text-[11px] text-brand-gold font-normal">Tüm şablonlarda geçerlidir</span>
                            </label>
                            
                            <input
                              type="url"
                              value={formRecord.audioUrl || ''}
                              onChange={e => setFormRecord({ ...formRecord, audioUrl: e.target.value })}
                              placeholder="https://drive.google.com/file/d/... VEYA https://ornek.com/muzik.mp3"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />

                            {/* PRESET MUSIC BUTTONS */}
                            <div className="pt-1">
                              <span className="text-[11px] text-brand-slate/60 block mb-1.5 font-medium">
                                Hızlı Hazır Müzik Seçimi:
                              </span>
                              <div className="flex flex-wrap gap-2">
                                <button
                                  type="button"
                                  onClick={() => setFormRecord({ ...formRecord, audioUrl: 'https://cdn.pixabay.com/download/audio/2022/05/27/audio_1808fbf07a.mp3?filename=wedding-piano-113527.mp3' })}
                                  className="px-3 py-1.5 bg-brand-gold/10 hover:bg-brand-gold/20 text-brand-gold border border-brand-gold/30 rounded-lg text-xs font-medium transition-colors"
                                >
                                  🎹 Düğün Piyanosu
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setFormRecord({ ...formRecord, audioUrl: 'https://cdn.pixabay.com/download/audio/2022/03/15/audio_c8c886e395.mp3?filename=romantic-violin-10332.mp3' })}
                                  className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-xs font-medium transition-colors"
                                >
                                  🎻 Romantik Keman
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setFormRecord({ ...formRecord, audioUrl: 'https://cdn.pixabay.com/download/audio/2022/01/18/audio_d0a13f69d2.mp3?filename=acoustic-love-18342.mp3' })}
                                  className="px-3 py-1.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-lg text-xs font-medium transition-colors"
                                >
                                  🎸 Klasik Akustik
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setFormRecord({ ...formRecord, audioUrl: '' })}
                                  className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 border border-gray-300 rounded-lg text-xs font-medium transition-colors"
                                >
                                  🚫 Müzik Yok
                                </button>
                              </div>
                            </div>

                            {formRecord.audioUrl && extractDriveId(formRecord.audioUrl) && (
                              <div className="mt-2 p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-1.5">
                                  <Sparkles className="w-4 h-4 text-emerald-600 shrink-0" />
                                  <span>Google Drive MP3 ses akışı tespit edildi ve otomatik olarak proxy akışına bağlandı.</span>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* CARD 5.5: DAVETİYE FOTOĞRAFLARI (GOOGLE DRIVE) & BİLDİRİM E-POSTASI */}
                      <div className="bg-brand-ivory/30 p-5 rounded-2xl border border-brand-slate/10 space-y-4">
                        <h5 className="font-serif text-base font-semibold text-brand-slate flex items-center gap-2 border-b border-brand-slate/10 pb-2">
                          <ImageIcon className="w-4 h-4 text-brand-gold" /> 6. Davetiye Fotoğrafları (Google Drive) & E-Posta Bilgisi
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {/* HERO PHOTO URL */}
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Gelin & Damat Ana Kapak Görseli (Google Drive Linki veya Doğrudan Resim URL)
                            </label>
                            <input
                              type="text"
                              value={formRecord.heroPhotoUrl || ''}
                              onChange={e => setFormRecord({ ...formRecord, heroPhotoUrl: e.target.value })}
                              placeholder="Örn: https://drive.google.com/file/d/1o3dd7gsUOuxDP339yhzIBE6vhauxiOXZ/view VEYA https://images.unsplash.com/photo-..."
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                            <p className="text-[11px] text-brand-slate/60 mt-1">
                              * Google Drive paylaşım linklerini otomatik olarak doğrudan davetiye kapağında gösterilecek formata dönüştürürüz.
                            </p>
                          </div>

                          {/* GALLERY URLS */}
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Fotoğraf Galerisi Görselleri (Her Satıra 1 Google Drive / Resim Linki)
                            </label>
                            <textarea
                              rows={3}
                              value={formRecord.galleryUrls || ''}
                              onChange={e => setFormRecord({ ...formRecord, galleryUrls: e.target.value })}
                              placeholder="https://drive.google.com/file/d/1.../view&#10;https://drive.google.com/file/d/2.../view"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm font-mono focus:border-brand-gold focus:outline-none"
                            />
                            <p className="text-[11px] text-brand-slate/60 mt-1">
                              Birden fazla fotoğraf eklemek için linkleri alt alta yapıştırın.
                            </p>
                          </div>

                          {/* EMAIL */}
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Müşteri E-Posta Adresi (RSVP / LCV Bildirimleri İçin)
                            </label>
                            <input
                              type="email"
                              value={formRecord.email || ''}
                              onChange={e => setFormRecord({ ...formRecord, email: e.target.value })}
                              placeholder="Örn: gelin.damat@gmail.com"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            />
                            <p className="text-[11px] text-brand-slate/60 mt-1">
                              * Misafir katılım bildirimleri (RSVP) bu e-posta adresiyle eşleşir ve yönetim panelinde listelenir.
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* CARD 6: SEÇİLİ QR EL KARTI & BASKI ÜRETİMİ */}
                      <div className="bg-brand-ivory/40 p-5 rounded-2xl border border-brand-gold/30 space-y-4">
                        <h5 className="font-serif text-base font-semibold text-brand-slate flex items-center justify-between border-b border-brand-slate/10 pb-2">
                          <span className="flex items-center gap-2">
                            <QrCode className="w-4 h-4 text-brand-gold" /> 7. Müşteri QR El Kartı Modeli & Karekod Hedef Bağlantısı
                          </span>
                          <span className="text-xs font-semibold text-brand-gold bg-brand-gold/10 px-2.5 py-1 rounded-full border border-brand-gold/20">
                            Fiziksel Baskı & PDF
                          </span>
                        </h5>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Müşterinin Seçtiği El Kartı Modeli
                            </label>
                            <select
                              value={formRecord.handCardModelId || 'bahce-sage'}
                              onChange={e => setFormRecord({ ...formRecord, handCardModelId: e.target.value })}
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm focus:border-brand-gold focus:outline-none"
                            >
                              {handCardModels.map(m => (
                                <option key={m.id} value={m.id}>
                                  {m.name} ({m.category})
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Karekodun Yönleneceği Hedef URL (QR Linki)
                            </label>
                            <input
                              type="url"
                              value={formRecord.qrTargetUrl || `https://dugun.polimersoft.com/ani-duvari/${formRecord.slug}`}
                              onChange={e => setFormRecord({ ...formRecord, qrTargetUrl: e.target.value })}
                              placeholder="https://dugun.polimersoft.com/ani-duvari/slug"
                              className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm font-mono focus:border-brand-gold focus:outline-none"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-xs font-bold text-brand-slate/80 uppercase tracking-wider mb-1">
                              Google Drive Fotoğraf & Anı Klasör URL (Tüm Yüklemeler)
                            </label>
                            <div className="flex gap-2">
                              <input
                                type="url"
                                value={formRecord.driveFolderUrl || 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link'}
                                onChange={e => setFormRecord({ ...formRecord, driveFolderUrl: e.target.value })}
                                placeholder="https://drive.google.com/drive/folders/..."
                                className="w-full bg-white border border-brand-slate/15 rounded-xl px-4 py-2.5 text-sm font-mono focus:border-brand-gold focus:outline-none"
                              />
                              {formRecord.driveFolderUrl && (
                                <a
                                  href={formRecord.driveFolderUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 shrink-0 transition-colors"
                                >
                                  <span>Klasörü Aç</span>
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              )}
                            </div>
                            <p className="text-[11px] text-brand-slate/60 mt-1">
                              * Misafirlerinizin yüklediği tüm fotoğraflar bu Google Drive arşiv klasöründe depolanır.
                            </p>
                          </div>
                        </div>

                        <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-brand-slate/10">
                          <p className="text-xs text-brand-slate/70 italic">
                            * QR koda telefon okutulduğunda bu link açılır. Baskı modalinde de anında güncellenir.
                          </p>

                          <button
                            type="button"
                            onClick={() => setIsPrintModalOpen(true)}
                            className="w-full sm:w-auto bg-brand-gold hover:bg-brand-gold-light text-white font-semibold py-3 px-6 rounded-xl shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-xs uppercase tracking-wider shrink-0"
                          >
                            <Printer className="w-4 h-4" />
                            <span>Baskı Al / Şablon Yükle ({formRecord.brideName} & {formRecord.groomName})</span>
                          </button>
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

            {/* TAB: USER MANAGEMENT & ASSIGNMENTS */}
            {activeTab === 'users' && userRole === 'admin' && (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-brand-slate/10 pb-4">
                  <div>
                    <h3 className="font-serif text-2xl text-brand-slate">Kullanıcı Yönetimi & Davetiye Bağlantıları</h3>
                    <p className="text-xs text-brand-slate/60 mt-1">
                      Kayıtlı kullanıcıları görün, yeni çift/acente hesabı ekleyin, özel davetiye linklerini atayın ve şifreleri düzenleyin.
                    </p>
                  </div>
                  <button 
                    onClick={fetchUsers}
                    className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-brand-slate font-bold rounded-xl text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Listeyi Yenile
                  </button>
                </div>

                {/* Form: Add New User */}
                <div className="bg-gradient-to-r from-amber-50/50 via-white to-orange-50/30 p-6 rounded-2xl border border-brand-gold/30 shadow-xs">
                  <h4 className="font-serif text-lg font-bold text-brand-slate mb-4 flex items-center gap-2">
                    <Plus className="w-5 h-5 text-brand-gold" /> Yeni Kullanıcı Kaydet & Davetiye Linki Ata
                  </h4>
                  <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                    <div>
                      <label className="block text-xs font-bold text-brand-slate mb-1">Kullanıcı Adı *</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="ör: umut123 veya ahmet-fatma" 
                        value={newUserForm.username}
                        onChange={e => setNewUserForm({ ...newUserForm, username: e.target.value })}
                        className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand-gold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-brand-slate mb-1">Şifre *</label>
                      <input 
                        type="text" 
                        required 
                        placeholder="Şifre belirleyin" 
                        value={newUserForm.password}
                        onChange={e => setNewUserForm({ ...newUserForm, password: e.target.value })}
                        className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand-gold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-brand-slate mb-1">Rol / Hesap Tipi</label>
                      <select 
                        value={newUserForm.role}
                        onChange={e => setNewUserForm({ ...newUserForm, role: e.target.value })}
                        className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand-gold"
                      >
                        <option value="couple">Çift / Müşteri (Düğün Sahibi)</option>
                        <option value="company">Şirket / Organizatör / Acente</option>
                        <option value="admin">Sistem Yöneticisi (Admin)</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-brand-slate mb-1">Atanacak Davetiye Linki (Slug)</label>
                      <select 
                        value={newUserForm.assignedSlug}
                        onChange={e => setNewUserForm({ ...newUserForm, assignedSlug: e.target.value })}
                        className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand-gold"
                      >
                        <option value="">-- Davetiye Seçin (İsteğe Bağlı) --</option>
                        {invitationsList.map(inv => (
                          <option key={inv.slug} value={inv.slug}>
                            {inv.brideName} & {inv.groomName} ({inv.slug})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="md:col-span-2 lg:col-span-4 flex justify-end">
                      <button 
                        type="submit"
                        className="bg-brand-slate hover:bg-brand-slate-light text-white font-bold py-3 px-6 rounded-xl text-xs uppercase tracking-wider flex items-center gap-2 shadow-sm transition-colors"
                      >
                        <Check className="w-4 h-4 text-brand-gold" /> Kullanıcıyı Kaydet
                      </button>
                    </div>
                  </form>
                </div>

                {/* Registered Users Table */}
                <div className="bg-white rounded-2xl border border-brand-slate/10 shadow-sm overflow-hidden">
                  <div className="p-5 border-b border-brand-slate/10 bg-brand-ivory/50 flex justify-between items-center">
                    <h4 className="font-serif text-lg font-bold text-brand-slate">Kayıtlı Kullanıcı Listesi ({usersList.length})</h4>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-brand-slate/80">
                      <thead className="text-xs uppercase bg-brand-ivory text-brand-slate/60 border-b border-brand-slate/10">
                        <tr>
                          <th className="px-5 py-3.5 font-bold">Kullanıcı Adı</th>
                          <th className="px-5 py-3.5 font-bold">Rol</th>
                          <th className="px-5 py-3.5 font-bold">Atanan Davetiye Linki</th>
                          <th className="px-5 py-3.5 font-bold">Şifre</th>
                          <th className="px-5 py-3.5 font-bold">Kayıt Tarihi</th>
                          <th className="px-5 py-3.5 font-bold text-right">İşlemler</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {usersList.length > 0 ? (
                          usersList.map(u => {
                            const targetSlug = u.assignedSlug || (u.role === 'couple' ? u.username : 'umut-ayse');
                            return (
                              <tr key={u.id} className="hover:bg-gray-50/60 transition-colors">
                                <td className="px-5 py-4 font-bold text-brand-slate">
                                  <div className="flex items-center gap-2">
                                    <span className="w-8 h-8 rounded-full bg-brand-gold/10 text-brand-gold flex items-center justify-center font-bold text-xs uppercase">
                                      {u.username ? u.username.slice(0, 2) : 'US'}
                                    </span>
                                    <span>{u.username}</span>
                                  </div>
                                </td>
                                <td className="px-5 py-4">
                                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                                    u.role === 'admin' ? 'bg-purple-100 text-purple-800' :
                                    u.role === 'company' ? 'bg-blue-100 text-blue-800' : 'bg-emerald-100 text-emerald-800'
                                  }`}>
                                    {u.role === 'admin' ? 'Sistem Yöneticisi (Admin)' : u.role === 'company' ? 'Acente / Şirket' : 'Çift / Müşteri'}
                                  </span>
                                </td>
                                <td className="px-5 py-4 font-mono text-xs">
                                  {targetSlug ? (
                                    <a 
                                      href={`/davetiye/${targetSlug}`} 
                                      target="_blank" 
                                      rel="noreferrer"
                                      className="text-brand-gold hover:underline flex items-center gap-1 font-semibold"
                                    >
                                      <span>dugun.polimersoft.com/davetiye/{targetSlug}</span>
                                      <ExternalLink className="w-3 h-3 shrink-0" />
                                    </a>
                                  ) : (
                                    <span className="text-gray-400 italic">Atama yapılmadı</span>
                                  )}
                                </td>
                                <td className="px-5 py-4">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono bg-gray-100 px-2.5 py-1 rounded text-xs font-bold text-brand-slate">
                                      {u.password || '••••••'}
                                    </span>
                                    <button
                                      onClick={() => {
                                        const newP = prompt(`"${u.username}" kullanıcısı için yeni şifre giriniz:`, u.password || '');
                                        if (newP !== null && newP.trim().length > 0) {
                                          handleUpdateUserPassword(u.id, newP.trim());
                                        }
                                      }}
                                      className="text-xs text-blue-600 hover:text-blue-800 underline font-medium"
                                    >
                                      Şifre Değiştir
                                    </button>
                                  </div>
                                </td>
                                <td className="px-5 py-4 text-xs text-brand-slate/50">
                                  {u.createdAt ? new Date(u.createdAt).toLocaleDateString('tr-TR') : 'Sistem Varsayılanı'}
                                </td>
                                <td className="px-5 py-4 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      onClick={() => {
                                        const newSlug = prompt(`"${u.username}" kullanıcısına atanacak davetiye slug'ını giriniz:`, targetSlug);
                                        if (newSlug !== null) {
                                          handleUpdateUserSlug(u.id, newSlug.trim());
                                        }
                                      }}
                                      className="px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-xs font-bold transition-colors"
                                    >
                                      Link Ata
                                    </button>
                                    {u.username !== 'admin' && (
                                      <button
                                        onClick={() => handleDeleteUser(u.id, u.username)}
                                        className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                                        title="Kullanıcıyı Sil"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })
                        ) : (
                          <tr>
                            <td colSpan={6} className="text-center py-10 text-gray-500 text-sm">
                              Kayıtlı kullanıcı bulunamadı.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section: Admin Own Password Change */}
                <div className="bg-white p-6 rounded-2xl border border-brand-slate/10 shadow-sm max-w-md">
                  <h4 className="font-serif text-lg font-bold text-brand-slate mb-3 flex items-center gap-2">
                    <Lock className="w-5 h-5 text-brand-gold" /> Admin Kendi Şifresini Değiştir
                  </h4>
                  <form onSubmit={handleChangeAdminPassword} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-brand-slate mb-1">Yeni Admin Şifresi</label>
                      <input 
                        type="password" 
                        required 
                        placeholder="Yeni şifre" 
                        value={adminPassForm.newPassword}
                        onChange={e => setAdminPassForm({ ...adminPassForm, newPassword: e.target.value })}
                        className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand-gold"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-brand-slate mb-1">Yeni Admin Şifresi (Tekrar)</label>
                      <input 
                        type="password" 
                        required 
                        placeholder="Yeni şifre tekrarı" 
                        value={adminPassForm.confirmPassword}
                        onChange={e => setAdminPassForm({ ...adminPassForm, confirmPassword: e.target.value })}
                        className="w-full bg-white border border-gray-300 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-1 focus:ring-brand-gold"
                      />
                    </div>
                    <button 
                      type="submit" 
                      className="w-full bg-brand-gold hover:bg-brand-gold-light text-white font-bold py-3 rounded-xl text-xs uppercase tracking-wider transition-colors shadow-sm"
                    >
                      Admin Şifremi Güncelle
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* TAB: REAL PLATFORM STATS */}
            {activeTab === 'platform_stats' && userRole === 'admin' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-brand-slate/10 pb-4">
                  <div>
                    <h3 className="font-serif text-2xl text-brand-slate flex items-center gap-2">
                      <span>Canlı Platform İstatistikleri</span>
                      <span className="text-xs bg-brand-gold text-white font-sans px-2.5 py-0.5 rounded-full font-bold">
                        Canlı Veritabanı
                      </span>
                    </h3>
                    <p className="text-xs text-brand-slate/60 mt-1">
                      dugun.polimersoft.com platformundaki gerçek zamanlı düğün, kullanıcı ve katılım verileri.
                    </p>
                  </div>
                  <button 
                    onClick={fetchPlatformStats}
                    className="px-4 py-2 bg-brand-gold/10 hover:bg-brand-gold/20 text-brand-gold font-bold rounded-xl text-xs flex items-center gap-2 transition-all"
                  >
                    <RefreshCw className="w-4 h-4" /> İstatistikleri Yenile
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  <div className="bg-white border border-brand-slate/10 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold text-brand-slate/60 uppercase tracking-wider">Aktif Düğün & Davetiyeler</span>
                      <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-brand-gold">
                        <Heart className="w-5 h-5" />
                      </div>
                    </div>
                    <p className="text-4xl font-serif font-bold text-brand-slate">{platformStats.totalWeddings || 0}</p>
                    <p className="text-xs text-emerald-600 mt-2 flex items-center gap-1 font-medium">
                      <span>✓ Sistemde aktif davetiye adedi</span>
                    </p>
                  </div>

                  <div className="bg-white border border-brand-slate/10 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold text-brand-slate/60 uppercase tracking-wider">Kayıtlı Kullanıcılar</span>
                      <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                        <Users className="w-5 h-5" />
                      </div>
                    </div>
                    <p className="text-4xl font-serif font-bold text-brand-slate">{platformStats.totalUsers || 0}</p>
                    <p className="text-xs text-brand-slate/60 mt-2 font-medium">
                      Kayıtlı Admin, Acente ve Çift hesapları
                    </p>
                  </div>

                  <div className="bg-white border border-brand-slate/10 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold text-brand-slate/60 uppercase tracking-wider">Katılım Yanıtları (RSVP)</span>
                      <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                        <Check className="w-5 h-5" />
                      </div>
                    </div>
                    <p className="text-4xl font-serif font-bold text-brand-slate">{platformStats.totalRsvpEntries || 0}</p>
                    <div className="mt-2 text-xs text-brand-slate/70 flex items-center justify-between border-t border-gray-100 pt-2">
                      <span className="text-emerald-700 font-bold">✓ Katılan: {platformStats.attendingGuests || 0} Kişi</span>
                      <span className="text-rose-600 font-semibold">✕ Katılamayan: {platformStats.declinedGuests || 0}</span>
                    </div>
                  </div>

                  <div className="bg-white border border-brand-slate/10 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold text-brand-slate/60 uppercase tracking-wider">Toplanan Anı & Fotoğraflar</span>
                      <div className="w-10 h-10 rounded-xl bg-purple-50 flex items-center justify-center text-purple-600">
                        <ImageIcon className="w-5 h-5" />
                      </div>
                    </div>
                    <p className="text-4xl font-serif font-bold text-brand-slate">{platformStats.totalPosts || 0}</p>
                    <p className="text-xs text-brand-slate/60 mt-2 font-medium">
                      Misafirler tarafından anı duvarına yüklenen medya
                    </p>
                  </div>

                  <div className="bg-white border border-brand-slate/10 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-bold text-brand-slate/60 uppercase tracking-wider">Gelen Siparişler</span>
                      <div className="w-10 h-10 rounded-xl bg-orange-50 flex items-center justify-center text-orange-600">
                        <FileText className="w-5 h-5" />
                      </div>
                    </div>
                    <p className="text-4xl font-serif font-bold text-brand-slate">{platformStats.totalOrders || 0}</p>
                    <p className="text-xs text-brand-slate/60 mt-2 font-medium">
                      Web sitesi üzerinden gelen davetiye siparişleri
                    </p>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'rsvps' && (userRole === 'company' || userRole === 'admin' || userRole === 'couple') && (
              <div className="space-y-6">
                {/* Share Link Banner */}
                <div className="p-5 bg-gradient-to-r from-brand-ivory to-amber-50 rounded-2xl border border-brand-gold/30 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
                  <div>
                    <h4 className="font-serif text-lg font-bold text-brand-slate flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-brand-gold" /> Müşteri / Çift Davetiye Web Adresi
                    </h4>
                    <p className="text-xs text-brand-slate/70 mt-1 font-mono">
                      https://dugun.polimersoft.com/davetiye/{editingSlug || formRecord.slug}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`https://dugun.polimersoft.com/davetiye/${editingSlug || formRecord.slug}`);
                        alert('Davetiye linki panoya kopyalandı!');
                      }}
                      className="flex-1 sm:flex-none px-4 py-2.5 bg-white border border-brand-slate/20 hover:border-brand-gold rounded-xl text-xs font-bold text-brand-slate transition-colors flex items-center justify-center gap-1.5"
                    >
                      <span>Linki Kopyala</span>
                    </button>
                    <a
                      href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`Düğün Davetiyemiz: https://dugun.polimersoft.com/davetiye/${editingSlug || formRecord.slug}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 sm:flex-none px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm"
                    >
                      <span>WhatsApp'ta Paylaş</span>
                    </a>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                  <div>
                    <h3 className="font-serif text-2xl text-brand-slate">Katılım Bildirimleri (RSVP Mesajları)</h3>
                    <p className="text-xs text-brand-slate/60 mt-0.5">Davetiyeniz üzerinden iletilen katılım yanıtları ve misafir dilekleri.</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => fetchRsvps(editingSlug || formRecord.slug)} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-brand-slate rounded-lg text-xs font-medium flex items-center gap-1.5">
                      <RefreshCw className="w-3.5 h-3.5" /> Yenile
                    </button>
                    <span className="bg-brand-gold/15 text-brand-gold px-3 py-1.5 rounded-xl text-xs font-bold border border-brand-gold/30">
                      Toplam Katılan: {rsvpList.filter(item => item.status !== 'katilamiyor' && item.status !== 'attending_no' && item.status !== 'katilamayacak').reduce((sum, item) => sum + (Number(item.guestCount) || (item.status === 'katilamiyor' ? 0 : 1)), 0)} Kişi
                    </span>
                  </div>
                </div>
                
                <div className="overflow-x-auto bg-white rounded-2xl border border-brand-slate/10 shadow-sm">
                  <table className="w-full text-left text-sm text-brand-slate/80">
                    <thead className="text-xs uppercase bg-brand-ivory text-brand-slate/60 border-b border-brand-slate/10">
                      <tr>
                        <th className="px-5 py-3.5 font-bold">Misafir / İsim</th>
                        <th className="px-5 py-3.5 font-bold">Katılım Durumu</th>
                        <th className="px-5 py-3.5 font-bold">Gelecek Kişi Sayısı</th>
                        <th className="px-5 py-3.5 font-bold">Özel Not / Dilek</th>
                        <th className="px-5 py-3.5 font-bold">Tarih</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {rsvpList.length > 0 ? (
                        rsvpList.map((rsvp: any) => {
                          const isAttending = rsvp.status === 'onaylandi' || rsvp.status === 'attending_yes' || rsvp.status === 'katilacak' || rsvp.status === 'evet' || (!rsvp.status && rsvp.guestCount > 0) || rsvp.guestCount > 0;
                          return (
                            <tr key={rsvp.id || Math.random()} className={!isAttending ? 'bg-rose-50/40' : 'hover:bg-gray-50/60'}>
                              <td className="px-5 py-4 font-bold text-brand-slate">
                                <div className="flex items-center gap-2">
                                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isAttending ? 'bg-emerald-500' : 'bg-rose-500'}`}></span>
                                  <span className={!isAttending ? 'line-through text-brand-slate/60' : ''}>{rsvp.name}</span>
                                </div>
                              </td>
                              <td className="px-5 py-4">
                                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${isAttending ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                                  {isAttending ? '✓ Katılıyor' : '✕ Katılamıyor'}
                                </span>
                              </td>
                              <td className="px-5 py-4 font-semibold text-brand-slate">
                                {isAttending ? `${rsvp.guestCount || 1} Kişi` : '0 Kişi'}
                              </td>
                              <td className="px-5 py-4 text-brand-slate/70 italic">
                                {rsvp.notes || '-'}
                              </td>
                              <td className="px-5 py-4 text-xs text-brand-slate/50">
                                {rsvp.createdAt ? new Date(rsvp.createdAt).toLocaleString('tr-TR') : 'Bugün'}
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={5} className="text-center py-12 text-brand-slate/50 text-sm">
                            Henüz katılım bildirimi (RSVP) bulunmuyor. Misafirleriniz davetiye sayfasından katılım bildirdiğinde burada anında görüntülenecektir.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {activeTab === 'wall' && (
              <div className="space-y-6">
                {/* Header Banner */}
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 bg-emerald-50/80 p-5 rounded-2xl border border-emerald-200 shadow-sm">
                  <div>
                    <h3 className="font-serif text-xl text-brand-slate flex items-center gap-2">
                      <span>Gelen Fotoğraf & Anılar</span>
                      <span className="text-xs bg-emerald-700 text-white font-sans px-2.5 py-0.5 rounded-full font-bold">
                        {adminWallPosts.length} Adet
                      </span>
                    </h3>
                    <p className="text-xs text-brand-slate/70 mt-1">
                      {formRecord.brideName} & {formRecord.groomName} düğünü için misafirlerin yüklediği fotoğraf ve videolar.
                    </p>
                  </div>

                  {userRole === 'admin' && (
                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                      <button
                        onClick={handleSyncToDrive}
                        disabled={isSyncing}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm disabled:opacity-70"
                      >
                        {isSyncing ? (
                          <>
                            <RefreshCw className="w-4 h-4 animate-spin" />
                            <span>Eşitleniyor...</span>
                          </>
                        ) : (
                          <>
                            <RefreshCw className="w-4 h-4" />
                            <span>Google Drive'a Yedekle</span>
                          </>
                        )}
                      </button>
                      <a
                        href={formRecord.driveFolderUrl || 'https://drive.google.com/drive/folders/1R_Tue6eXJFXVNPHRsDpzZ1T2C7Pir0Rp?usp=drive_link'}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm"
                      >
                        <ExternalLink className="w-4 h-4" />
                        <span>Drive Klasörü</span>
                      </a>
                    </div>
                  )}
                </div>

                {/* Batch Action Toolbar */}
                <div className="bg-white p-4 rounded-2xl border border-brand-slate/10 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={selectAllPosts}
                      className="px-3.5 py-2 bg-brand-ivory hover:bg-brand-gold/10 text-brand-slate border border-brand-slate/15 rounded-xl text-xs font-bold transition-colors flex items-center gap-2"
                    >
                      {selectedPostIds.length === adminWallPosts.length && adminWallPosts.length > 0 ? (
                        <>
                          <CheckSquare className="w-4 h-4 text-brand-gold" />
                          <span>Seçimi Kaldır</span>
                        </>
                      ) : (
                        <>
                          <Square className="w-4 h-4 text-brand-slate/60" />
                          <span>Tümünü Seç ({adminWallPosts.length})</span>
                        </>
                      )}
                    </button>

                    {selectedPostIds.length > 0 && (
                      <span className="bg-amber-100 text-amber-900 border border-amber-300/60 px-3 py-1 rounded-lg text-xs font-bold">
                        {selectedPostIds.length} Adet Medya Seçildi
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleBatchDownloadZip}
                      disabled={isDownloadingZip || adminWallPosts.length === 0}
                      className="flex-1 sm:flex-none px-4 py-2.5 bg-brand-gold hover:bg-brand-gold-light text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm disabled:opacity-50"
                    >
                      <DownloadCloud className={`w-4 h-4 ${isDownloadingZip ? 'animate-bounce' : ''}`} />
                      <span>
                        {isDownloadingZip
                          ? 'ZIP Hazırlanıyor...'
                          : selectedPostIds.length > 0
                          ? `Seçilenleri Toplu İndir (${selectedPostIds.length} Öğe ZIP)`
                          : `Tümünü ZIP İndir (${adminWallPosts.length} Öğe)`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={handleBatchDelete}
                      disabled={selectedPostIds.length === 0}
                      className="flex-1 sm:flex-none px-4 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Seçilenleri Kalıcı Sil ({selectedPostIds.length})</span>
                    </button>
                  </div>
                </div>

                {/* Media Grid */}
                {adminWallPosts.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 sm:gap-6">
                    {adminWallPosts.map(post => {
                      const isSelected = selectedPostIds.includes(post.id);
                      return (
                        <div 
                          key={post.id} 
                          className={`relative border rounded-2xl overflow-hidden group bg-white transition-all ${
                            isSelected ? 'ring-2 ring-brand-gold border-brand-gold shadow-md' : 'border-brand-slate/10 hover:shadow-md'
                          }`}
                        >
                          {/* Selection Checkbox Overlay */}
                          <button
                            type="button"
                            onClick={() => toggleSelectPost(post.id)}
                            className={`absolute top-3 left-3 z-10 w-7 h-7 rounded-lg flex items-center justify-center transition-all ${
                              isSelected 
                                ? 'bg-brand-gold text-white shadow-md scale-105' 
                                : 'bg-black/40 text-white hover:bg-black/60 backdrop-blur-xs'
                            }`}
                            title={isSelected ? "Seçimi Kaldır" : "Seç"}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </button>

                          {post.type === 'video' || (post.content && post.content.startsWith('data:video')) ? (
                            <div className="aspect-square bg-black overflow-hidden flex items-center justify-center">
                              <video src={formatMediaUrl(post.content)} controls className="w-full h-full object-contain" />
                            </div>
                          ) : post.type === 'image' || (post.content && post.content.startsWith('data:image')) || (post.content && post.content.match(/^(\/uploads|http)/)) ? (
                            <div className="aspect-square bg-brand-ivory overflow-hidden cursor-pointer" onClick={() => toggleSelectPost(post.id)}>
                              <img src={formatMediaUrl(post.content)} alt="Anı" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                            </div>
                          ) : (
                            <div className="aspect-square bg-brand-ivory/80 p-4 flex items-center justify-center text-center text-sm italic text-brand-slate cursor-pointer" onClick={() => toggleSelectPost(post.id)}>
                              "{post.content}"
                            </div>
                          )}

                          <div className="p-3 bg-white flex justify-between items-center border-t border-gray-100">
                            <div className="min-w-0 pr-2">
                              <span className="text-xs font-bold block truncate text-brand-slate">{post.guestName || 'Misafir'}</span>
                              <span className="text-[10px] text-gray-400 block">{post.timestamp || 'Yeni'}</span>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDownloadSingleMedia(post);
                                }}
                                className="p-1.5 text-brand-slate/70 hover:text-brand-gold hover:bg-brand-gold/10 rounded-lg transition-colors"
                                title="İndir"
                              >
                                <Download className="w-4 h-4" />
                              </button>
                              <button 
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeletePost(post.id);
                                }}
                                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors" 
                                title="Kalıcı Sil"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white p-12 rounded-2xl border border-brand-slate/10 text-center text-brand-slate/60 text-sm">
                    Henüz hiç fotoğraf veya video yüklenmemiş. Misafirleriniz davetiye sayfasından anı paylaştıkça burada listelenecektir.
                  </div>
                )}
              </div>
            )}

            {activeTab === 'settings' && userRole === 'admin' && (
              <div className="max-w-xl">
                <h3 className="font-serif text-xl mb-6 text-brand-slate">{userRole === 'admin' ? 'Genel Platform Ayarları' : 'Sistem Ayarları'}</h3>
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

                    <button type="submit" className="bg-brand-slate hover:bg-brand-slate-light text-white px-8 py-3 rounded-lg font-medium transition-colors w-full">Ayarları Kaydet</button>
                  </form>
                ) : (
                  <div className="bg-white p-6 rounded-xl border border-brand-slate/10 shadow-sm text-sm text-brand-slate/80 leading-relaxed">
                    Davetiye ayrıntılarını (Gelin & Damat isimleri, tarihler, mekan, IBAN vb.) düzenlemek için yukarıdaki <strong>"Kişiye Özel Davetiye Düzenleyici"</strong> sekmesini kullanabilirsiniz.
                  </div>
                )}
              </div>
            )}

          </div>
        </div>

      </div>
      {/* HAND CARD PRINT & PDF MODAL */}
      <HandCardPrintModal
        isOpen={isPrintModalOpen}
        onClose={() => setIsPrintModalOpen(false)}
        brideName={formRecord.brideName}
        groomName={formRecord.groomName}
        slug={formRecord.slug}
        selectedModelId={formRecord.handCardModelId || 'bahce-sage'}
      />

      {/* Delete Confirmation Modal (Single Post) */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Silmek İstediğinize Emin Misiniz?</h3>
              <p className="text-sm text-gray-500">
                Seçtiğiniz bu medya öğesi kalıcı olarak silinecektir. Bu işlem geri alınamaz.
              </p>
            </div>
            
            <div className="flex border-t border-gray-100 bg-gray-50/50">
              <button 
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                disabled={isDeletingAdmin}
                className="flex-1 px-4 py-4 text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-colors border-r border-gray-100"
              >
                İptal
              </button>
              <button 
                type="button"
                onClick={confirmDeletePost}
                disabled={isDeletingAdmin}
                className="flex-1 px-4 py-4 text-sm font-bold text-rose-600 hover:bg-rose-50 transition-colors flex items-center justify-center gap-2"
              >
                {isDeletingAdmin ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Siliniyor...
                  </>
                ) : (
                  'Sil'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Batch Delete Confirmation Modal */}
      {batchDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-500 flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">Toplu Silme Onayı</h3>
              <p className="text-sm text-gray-500">
                Seçtiğiniz <span className="font-bold text-brand-slate">{selectedPostIds.length}</span> adet fotoğraf/video kalıcı olarak silinecektir. Emin misiniz?
              </p>
            </div>
            
            <div className="flex border-t border-gray-100 bg-gray-50/50">
              <button 
                type="button"
                onClick={() => setBatchDeleteConfirm(false)}
                disabled={isDeletingAdmin}
                className="flex-1 px-4 py-4 text-sm font-semibold text-gray-600 hover:bg-gray-100 transition-colors border-r border-gray-100"
              >
                İptal
              </button>
              <button 
                type="button"
                onClick={confirmBatchDelete}
                disabled={isDeletingAdmin}
                className="flex-1 px-4 py-4 text-sm font-bold text-rose-600 hover:bg-rose-50 transition-colors flex items-center justify-center gap-2"
              >
                {isDeletingAdmin ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    Siliniyor...
                  </>
                ) : (
                  'Sil'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
