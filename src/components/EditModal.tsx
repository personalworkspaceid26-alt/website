import React, { useEffect, useRef, useState } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  BadgeCheck,
  Cloud,
  ImagePlus,
  Link2,
  LogIn,
  LogOut,
  Plus,
  RotateCcw,
  Share2,
  Star,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  BioLinkItem,
  BioPageData,
  LinkIconKey,
  SocialPlatform,
} from '../types/bio';
import { DEFAULT_AVATAR_URL } from '../data/defaultBio';
import { LINK_ICON_OPTIONS, LinkIcon, SocialIcon } from './Icons';
import { sanitizeAvatarSrc } from '../utils/url';

interface EditModalProps {
  isOpen: boolean;
  data: BioPageData;
  user: FirebaseUser | null;
  isSyncing: boolean;
  onSignIn: () => void;
  onSignOut: () => void;
  onCopyShareLink: () => void;
  onChange: (updated: BioPageData) => void;
  onReset: () => void;
  onClose: () => void;
}

type EditorTab = 'profile' | 'links' | 'socials';

const SOCIAL_FIELDS: {
  key: SocialPlatform;
  label: string;
  placeholder: string;
  maxLength: number;
}[] = [
  {
    key: 'instagram',
    label: 'Instagram',
    placeholder: 'https://instagram.com/username atau @username',
    maxLength: 300,
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    placeholder: 'https://tiktok.com/@username atau @username',
    maxLength: 300,
  },
  {
    key: 'youtube',
    label: 'YouTube',
    placeholder: 'https://youtube.com/@channel atau @channel',
    maxLength: 300,
  },
  {
    key: 'whatsapp',
    label: 'WhatsApp',
    placeholder: '081234567890 atau https://wa.me/62812...',
    maxLength: 300,
  },
  {
    key: 'email',
    label: 'Email',
    placeholder: 'nama@domain.com',
    maxLength: 254,
  },
];

function compressImageDataUrl(dataUrl: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 400;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const compressed = canvas.toDataURL('image/jpeg', 0.82);
      resolve(compressed);
    };
    img.onerror = () => reject(new Error('Gagal memproses gambar.'));
    img.src = dataUrl;
  });
}

export const EditModal: React.FC<EditModalProps> = ({
  isOpen,
  data,
  user,
  isSyncing,
  onSignIn,
  onSignOut,
  onCopyShareLink,
  onChange,
  onReset,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<EditorTab>('profile');
  const [expandedLinkId, setExpandedLinkId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmReset(false);
      setUploadError(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const updateProfile = <K extends keyof BioPageData['profile']>(
    field: K,
    value: BioPageData['profile'][K]
  ) => {
    onChange({
      ...data,
      profile: {
        ...data.profile,
        [field]: value,
      },
    });
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setUploadError('Pilih berkas gambar yang valid (JPG, PNG, WebP).');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Ukuran berkas maksimal 5 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        try {
          const compressed = await compressImageDataUrl(reader.result);
          if (compressed.length > 195000) {
            setUploadError('Gambar terlalu besar setelah kompresi. Gunakan foto lain.');
            return;
          }
          updateProfile('avatarUrl', compressed);
        } catch {
          setUploadError('Gagal mengoptimalkan foto profil.');
        }
      }
    };
    reader.onerror = () => {
      setUploadError('Gagal membaca berkas gambar dari perangkat.');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddLink = () => {
    if (data.links.length >= 30) return;
    const newId = `link-${Date.now()}`;
    const newLink: BioLinkItem = {
      id: newId,
      title: 'Tautan Baru',
      subtitle: 'Tambahkan deskripsi singkat di sini',
      url: 'https://',
      icon: 'globe',
      featured: false,
    };
    onChange({
      ...data,
      links: [newLink, ...data.links],
    });
    setExpandedLinkId(newId);
  };

  const handleUpdateLink = (id: string, patch: Partial<BioLinkItem>) => {
    onChange({
      ...data,
      links: data.links.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    });
  };

  const handleDeleteLink = (id: string) => {
    onChange({
      ...data,
      links: data.links.filter((item) => item.id !== id),
    });
    if (expandedLinkId === id) {
      setExpandedLinkId(null);
    }
  };

  const handleMoveLink = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= data.links.length) return;
    const nextLinks = [...data.links];
    const [moved] = nextLinks.splice(index, 1);
    nextLinks.splice(target, 0, moved);
    onChange({
      ...data,
      links: nextLinks,
    });
  };

  const updateSocial = (platform: SocialPlatform, value: string) => {
    onChange({
      ...data,
      socials: {
        ...data.socials,
        [platform]: value,
      },
    });
  };

  const safePreviewAvatar = sanitizeAvatarSrc(data.profile.avatarUrl);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 shadow-2xl overflow-hidden text-zinc-900 dark:text-zinc-100"
      >
        {/* Drag Handle (Mobile) */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <span className="w-10 h-1.5 rounded-full bg-zinc-300 dark:bg-zinc-700" />
        </div>

        {/* Header Modal */}
        <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-b border-zinc-200 dark:border-white/10">
          <div>
            <h2
              id="edit-modal-title"
              className="text-base font-bold text-zinc-900 dark:text-zinc-50"
            >
              Edit Profil & Link
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {user
                ? isSyncing
                  ? 'Menyinkronkan ke cloud...'
                  : 'Tersinkronisasi otomatis ke akun Google'
                : 'Tersimpan di browser (masuk Google untuk simpan cloud)'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel edit"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Sinkronisasi Akun Google / Firebase */}
        <div className="px-5 py-2.5 bg-zinc-50 dark:bg-zinc-800/40 border-b border-zinc-200/70 dark:border-white/5 flex items-center justify-between gap-3">
          {user ? (
            <>
              <div className="flex items-center gap-2 min-w-0">
                <Cloud className="w-4 h-4 text-emerald-500 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-zinc-800 dark:text-zinc-100 truncate">
                    {user.displayName || user.email}
                  </div>
                  <div className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {user.email}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={onCopyShareLink}
                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
                >
                  Salin Link Publik
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Keluar dari akun"
                  aria-label="Keluar"
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg text-zinc-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400 hover:bg-zinc-200/70 dark:hover:bg-white/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2 min-w-0">
                <Cloud className="w-4 h-4 text-zinc-400 shrink-0" />
                <span className="text-xs text-zinc-600 dark:text-zinc-300 truncate">
                  Simpan & bagikan link bio di semua perangkat
                </span>
              </div>
              <button
                type="button"
                onClick={onSignIn}
                className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Masuk Google</span>
              </button>
            </>
          )}
        </div>

        {/* Tab Navigasi */}
        <div className="px-5 pt-3 pb-2 border-b border-zinc-100 dark:border-white/5">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-800/80">
            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'profile'
                  ? 'bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>Profil</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('links')}
              className={`min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'links'
                  ? 'bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>Tautan ({data.links.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('socials')}
              className={`min-h-[40px] flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                activeTab === 'socials'
                  ? 'bg-white dark:bg-zinc-950 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white'
              }`}
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Sosial</span>
            </button>
          </div>
        </div>

        {/* Isi Form Scrollable */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {activeTab === 'profile' && (
            <div className="space-y-4">
              {/* Pengaturan Foto Profil */}
              <div className="flex items-center gap-4 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-white/10">
                <div className="w-16 h-16 shrink-0 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-700 border border-zinc-300 dark:border-white/15 flex items-center justify-center">
                  {safePreviewAvatar ? (
                    <img
                      src={safePreviewAvatar}
                      alt="Pratinjau avatar"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <User className="w-7 h-7 text-zinc-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition-opacity"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Upload Foto</span>
                    </button>
                    {data.profile.avatarUrl !== DEFAULT_AVATAR_URL && (
                      <button
                        type="button"
                        onClick={() => updateProfile('avatarUrl', DEFAULT_AVATAR_URL)}
                        className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/10 transition-colors"
                      >
                        Foto Default
                      </button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </div>
                  {uploadError && (
                    <p className="text-xs text-rose-600 dark:text-rose-400">
                      {uploadError}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label
                  htmlFor="avatar-url-input"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                >
                  Atau Masukkan URL Foto Profil
                </label>
                <input
                  id="avatar-url-input"
                  type="url"
                  maxLength={1000}
                  value={
                    data.profile.avatarUrl.startsWith('data:')
                      ? ''
                      : data.profile.avatarUrl
                  }
                  onChange={(e) => updateProfile('avatarUrl', e.target.value)}
                  placeholder="https://contoh.com/foto-profil.jpg"
                  className="w-full h-11 px-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-white/10 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="display-name-input"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                  >
                    Nama Tampilan
                  </label>
                  <input
                    id="display-name-input"
                    type="text"
                    maxLength={50}
                    value={data.profile.displayName}
                    onChange={(e) => updateProfile('displayName', e.target.value)}
                    placeholder="Nama lengkap atau brand"
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-white/10 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
                <div>
                  <label
                    htmlFor="username-input"
                    className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                  >
                    Username Instagram
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-400">
                      @
                    </span>
                    <input
                      id="username-input"
                      type="text"
                      maxLength={30}
                      value={data.profile.username.replace(/^@/, '')}
                      onChange={(e) =>
                        updateProfile(
                          'username',
                          e.target.value.replace(/^@/, '').replace(/\s+/g, '')
                        )
                      }
                      placeholder="username"
                      className="w-full h-11 pl-8 pr-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-white/10 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-pink-500"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="bio-input"
                    className="text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                  >
                    Deskripsi Bio
                  </label>
                  <span className="text-[11px] tabular-nums text-zinc-400">
                    {data.profile.bio.length}/160
                  </span>
                </div>
                <textarea
                  id="bio-input"
                  rows={3}
                  maxLength={160}
                  value={data.profile.bio}
                  onChange={(e) => updateProfile('bio', e.target.value)}
                  placeholder="Ceritakan singkat tentang dirimu atau karyamu..."
                  className="w-full p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-white/10 text-sm text-zinc-900 dark:text-zinc-100 resize-none focus:outline-none focus:ring-2 focus:ring-pink-500"
                />
              </div>

              {/* Toggle Verified Badge */}
              <label className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-200/80 dark:border-white/10 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <BadgeCheck className="w-5 h-5 text-sky-500 shrink-0" />
                  <div>
                    <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      Centang Biru (Verified)
                    </div>
                    <div className="text-xs text-zinc-500 dark:text-zinc-400">
                      Tampilkan lencana terverifikasi di samping nama
                    </div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={data.profile.verified}
                  onChange={(e) => updateProfile('verified', e.target.checked)}
                  className="w-5 h-5 rounded accent-pink-500 cursor-pointer"
                />
              </label>
            </div>
          )}

          {activeTab === 'links' && (
            <div className="space-y-3">
              <button
                type="button"
                disabled={data.links.length >= 30}
                onClick={handleAddLink}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-semibold hover:opacity-90 disabled:opacity-45 active:scale-[0.99] transition-all"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {data.links.length >= 30
                    ? 'Maksimal 30 Tautan Tercapai'
                    : 'Tambah Tautan Baru'}
                </span>
              </button>

              {data.links.length === 0 ? (
                <div className="py-8 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-white/15">
                  <p className="text-sm text-zinc-500 dark:text-zinc-400">
                    Belum ada tautan. Klik tombol di atas untuk menambahkan.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {data.links.map((item, idx) => {
                    const isExpanded = expandedLinkId === item.id;
                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl border border-zinc-200 dark:border-white/10 bg-zinc-50/70 dark:bg-zinc-800/40 overflow-hidden"
                      >
                        <div className="flex items-center gap-2 p-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedLinkId(isExpanded ? null : item.id)
                            }
                            className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                          >
                            <span
                              className={`w-9 h-9 shrink-0 rounded-xl flex items-center justify-center ${
                                item.featured
                                  ? 'bg-pink-500/15 text-pink-600 dark:text-pink-400'
                                  : 'bg-zinc-200/70 dark:bg-white/10 text-zinc-700 dark:text-zinc-200'
                              }`}
                            >
                              <LinkIcon iconKey={item.icon} className="w-4 h-4" />
                            </span>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 truncate">
                                {item.title || 'Tautan Tanpa Judul'}
                              </div>
                              <div className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                                {item.url || 'Belum ada URL'}
                              </div>
                            </div>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateLink(item.id, {
                                  featured: !item.featured,
                                })
                              }
                              title={
                                item.featured
                                  ? 'Matikan Highlight'
                                  : 'Jadikan Highlight'
                              }
                              aria-label="Toggle tautan unggulan"
                              className={`min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl transition-colors ${
                                item.featured
                                  ? 'bg-amber-500/15 text-amber-500'
                                  : 'text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:bg-zinc-200/60 dark:hover:bg-white/10'
                              }`}
                            >
                              <Star
                                className="w-4 h-4"
                                fill={item.featured ? 'currentColor' : 'none'}
                              />
                            </button>

                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveLink(idx, -1)}
                              aria-label="Geser ke atas"
                              className="min-h-[38px] min-w-[34px] flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-white disabled:opacity-30 disabled:pointer-events-none hover:bg-zinc-200/60 dark:hover:bg-white/10 transition-colors"
                            >
                              <ArrowUp className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              disabled={idx === data.links.length - 1}
                              onClick={() => handleMoveLink(idx, 1)}
                              aria-label="Geser ke bawah"
                              className="min-h-[38px] min-w-[34px] flex items-center justify-center rounded-xl text-zinc-500 hover:text-zinc-900 dark:hover:text-white disabled:opacity-30 disabled:pointer-events-none hover:bg-zinc-200/60 dark:hover:bg-white/10 transition-colors"
                            >
                              <ArrowDown className="w-4 h-4" />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleDeleteLink(item.id)}
                              aria-label="Hapus tautan"
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="px-3 pb-3.5 pt-2 border-t border-zinc-200/70 dark:border-white/10 space-y-3 bg-white/70 dark:bg-zinc-900/50">
                            <div>
                              <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                                Judul Tautan
                              </label>
                              <input
                                type="text"
                                maxLength={100}
                                value={item.title}
                                onChange={(e) =>
                                  handleUpdateLink(item.id, {
                                    title: e.target.value,
                                  })
                                }
                                placeholder="Contoh: Portofolio Desain"
                                className="w-full h-10 px-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                                Subjudul Singkat
                              </label>
                              <input
                                type="text"
                                maxLength={160}
                                value={item.subtitle}
                                onChange={(e) =>
                                  handleUpdateLink(item.id, {
                                    subtitle: e.target.value,
                                  })
                                }
                                placeholder="Contoh: Lihat karya terbaru 2026"
                                className="w-full h-10 px-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1">
                                URL Tujuan
                              </label>
                              <input
                                type="url"
                                maxLength={500}
                                value={item.url}
                                onChange={(e) =>
                                  handleUpdateLink(item.id, {
                                    url: e.target.value,
                                  })
                                }
                                placeholder="https://contoh.com/halaman"
                                className="w-full h-10 px-3 rounded-xl bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-white/10 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500"
                              />
                            </div>

                            <div>
                              <span className="block text-[11px] font-semibold text-zinc-600 dark:text-zinc-400 mb-1.5">
                                Pilih Ikon
                              </span>
                              <div className="grid grid-cols-6 gap-1.5">
                                {LINK_ICON_OPTIONS.map((opt) => {
                                  const selected = item.icon === opt.key;
                                  return (
                                    <button
                                      key={opt.key}
                                      type="button"
                                      title={opt.label}
                                      onClick={() =>
                                        handleUpdateLink(item.id, {
                                          icon: opt.key as LinkIconKey,
                                        })
                                      }
                                      className={`h-10 rounded-xl flex items-center justify-center border transition-colors ${
                                        selected
                                          ? 'bg-pink-500 text-white border-pink-500'
                                          : 'bg-zinc-50 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 border-zinc-200 dark:border-white/10 hover:border-pink-400'
                                      }`}
                                    >
                                      <LinkIcon
                                        iconKey={opt.key}
                                        className="w-4 h-4"
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <label className="flex items-center justify-between pt-1 cursor-pointer">
                              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                                Tampilkan sebagai Highlight Unggulan
                              </span>
                              <input
                                type="checkbox"
                                checked={item.featured}
                                onChange={(e) =>
                                  handleUpdateLink(item.id, {
                                    featured: e.target.checked,
                                  })
                                }
                                className="w-4 h-4 rounded accent-pink-500 cursor-pointer"
                              />
                            </label>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'socials' && (
            <div className="space-y-3">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Kosongkan kolom jika ingin menyembunyikan ikon media sosial tertentu dari profil.
              </p>
              {SOCIAL_FIELDS.map((field) => (
                <div key={field.key}>
                  <label
                    htmlFor={`social-${field.key}`}
                    className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700 dark:text-zinc-300 mb-1.5"
                  >
                    <SocialIcon platform={field.key} className="w-3.5 h-3.5" />
                    <span>{field.label}</span>
                  </label>
                  <input
                    id={`social-${field.key}`}
                    type="text"
                    maxLength={field.maxLength}
                    value={data.socials[field.key]}
                    onChange={(e) => updateSocial(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="w-full h-11 px-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-800/70 border border-zinc-200 dark:border-white/10 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-pink-500"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Aksi */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-t border-zinc-200 dark:border-white/10 bg-zinc-50/80 dark:bg-zinc-950/60">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ke Default</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setConfirmReset(false);
                }}
                className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition-colors whitespace-nowrap"
              >
                Ya, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                Batal
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-sm font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
};
