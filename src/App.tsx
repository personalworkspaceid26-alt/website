/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { LogIn, Moon, PenLine, Share2, Sun } from 'lucide-react';
import { EditModal } from './components/EditModal';
import { LinkCard } from './components/LinkCard';
import { ProfileSection } from './components/ProfileSection';
import { Toast } from './components/Toast';
import { DEFAULT_BIO_DATA } from './data/defaultBio';
import { auth, googleProvider } from './firebase';
import {
  ensureUserDocument,
  sanitizeBioPagePayload,
  saveBioPageToFirestore,
  subscribeToBioPage,
} from './services/bioService';
import { BioPageData, ThemeMode } from './types/bio';
import { copyToClipboard } from './utils/url';

const STORAGE_DATA_KEY = 'biokita_data_v1';
const STORAGE_THEME_KEY = 'biokita_theme_v1';
const VALID_PAGE_ID_REGEX = /^[a-zA-Z0-9_-]{1,128}$/;

function getRequestedPageId(): string | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const uid = params.get('uid')?.trim() ?? '';
    return VALID_PAGE_ID_REGEX.test(uid) ? uid : null;
  } catch {
    return null;
  }
}

function loadSavedData(): BioPageData {
  try {
    const raw = window.localStorage.getItem(STORAGE_DATA_KEY);
    if (!raw) return DEFAULT_BIO_DATA;
    const parsed = JSON.parse(raw) as Partial<BioPageData>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_BIO_DATA;

    return sanitizeBioPagePayload({
      profile: {
        ...DEFAULT_BIO_DATA.profile,
        ...(parsed.profile ?? {}),
      },
      socials: {
        ...DEFAULT_BIO_DATA.socials,
        ...(parsed.socials ?? {}),
      },
      links: Array.isArray(parsed.links)
        ? parsed.links
        : DEFAULT_BIO_DATA.links,
    });
  } catch {
    return DEFAULT_BIO_DATA;
  }
}

function loadSavedTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(STORAGE_THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

export default function App() {
  const [bioData, setBioData] = useState<BioPageData>(loadSavedData);
  const [theme, setTheme] = useState<ThemeMode>(loadSavedTheme);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [viewedPageId, setViewedPageId] = useState<string | null>(
    getRequestedPageId
  );

  const toastTimerRef = useRef<number | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const bioDataRef = useRef<BioPageData>(bioData);
  const seededUidRef = useRef<string | null>(null);
  const [asyncError, setAsyncError] = useState<Error | null>(null);

  if (asyncError) {
    throw asyncError;
  }

  useEffect(() => {
    bioDataRef.current = bioData;
  }, [bioData]);

  // Sync theme to <html> class & localStorage
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  // Persist locally when in local/owner mode
  const isViewingForeignPage = Boolean(
    viewedPageId && (!user || viewedPageId !== user.uid)
  );

  useEffect(() => {
    if (isViewingForeignPage) return;
    try {
      window.localStorage.setItem(STORAGE_DATA_KEY, JSON.stringify(bioData));
    } catch {
      // Handle localStorage quota exceeded gracefully
    }
  }, [bioData, isViewingForeignPage]);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (firebaseUser) {
        void ensureUserDocument(firebaseUser).catch((err) => {
          setAsyncError(err instanceof Error ? err : new Error(String(err)));
        });
      }
    });
    return () => unsubscribe();
  }, []);

  // Firestore real-time subscription (either shared ?uid= or signed-in owner's bioPages/{uid})
  useEffect(() => {
    if (!authReady) return;
    const targetPageId = viewedPageId || user?.uid || null;
    if (!targetPageId) return;

    const unsubscribe = subscribeToBioPage(
      targetPageId,
      (remoteData) => {
        if (remoteData) {
          setBioData(remoteData);
        } else if (
          user &&
          targetPageId === user.uid &&
          seededUidRef.current !== user.uid
        ) {
          // First-time Google sign-in: seed Firestore with current local bioData
          seededUidRef.current = user.uid;
          setIsSyncing(true);
          void saveBioPageToFirestore(user.uid, bioDataRef.current)
            .catch((err) => {
              setAsyncError(err instanceof Error ? err : new Error(String(err)));
            })
            .finally(() => setIsSyncing(false));
        }
      },
      (err) => {
        setAsyncError(err);
      }
    );

    return () => unsubscribe();
  }, [authReady, user, viewedPageId]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2400);
  }, []);

  const scheduleCloudSave = useCallback(
    (nextData: BioPageData) => {
      if (!user || isViewingForeignPage) return;
      setIsSyncing(true);
      if (syncTimerRef.current !== null) {
        window.clearTimeout(syncTimerRef.current);
      }
      syncTimerRef.current = window.setTimeout(() => {
        void saveBioPageToFirestore(user.uid, nextData)
          .catch((err) => {
            setAsyncError(err instanceof Error ? err : new Error(String(err)));
          })
          .finally(() => setIsSyncing(false));
      }, 450);
    },
    [user, isViewingForeignPage]
  );

  const handleBioDataChange = useCallback(
    (updated: BioPageData) => {
      const clamped = sanitizeBioPagePayload(updated);
      setBioData(clamped);
      scheduleCloudSave(clamped);
    },
    [scheduleCloudSave]
  );

  const getShareableUrl = useCallback(() => {
    const activeUid = viewedPageId || user?.uid;
    const base = `${window.location.origin}${window.location.pathname}`;
    return activeUid ? `${base}?uid=${encodeURIComponent(activeUid)}` : base;
  }, [viewedPageId, user]);

  const handleCopyProfile = useCallback(async () => {
    const ok = await copyToClipboard(getShareableUrl());
    showToast(
      ok ? 'Tautan berhasil disalin!' : 'Gagal menyalin tautan profil.'
    );
  }, [getShareableUrl, showToast]);

  const handleResetDefault = useCallback(() => {
    setBioData(DEFAULT_BIO_DATA);
    try {
      window.localStorage.removeItem(STORAGE_DATA_KEY);
    } catch {
      // Ignore
    }
    scheduleCloudSave(DEFAULT_BIO_DATA);
    showToast('Profil & tautan dikembalikan ke default.');
  }, [scheduleCloudSave, showToast]);

  const handleSignIn = useCallback(async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (viewedPageId && viewedPageId !== result.user.uid) {
        const url = new URL(window.location.href);
        url.searchParams.delete('uid');
        window.history.replaceState({}, '', url.toString());
        setViewedPageId(null);
      }
      showToast('Berhasil masuk dengan Google!');
    } catch (error) {
      const msg = error instanceof Error ? error.message : '';
      if (!msg.includes('popup-closed-by-user')) {
        showToast('Gagal masuk dengan Google. Coba lagi.');
      }
    }
  }, [viewedPageId, showToast]);

  const handleSignOut = useCallback(async () => {
    try {
      await signOut(auth);
      seededUidRef.current = null;
      showToast('Berhasil keluar dari akun.');
    } catch {
      showToast('Gagal keluar dari akun.');
    }
  }, [showToast]);

  const handleReturnToOwnBio = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete('uid');
    window.history.replaceState({}, '', url.toString());
    setViewedPageId(null);
    setBioData(loadSavedData());
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 transition-colors duration-200">
      {/* Latar Belakang Ambient Glow Gradasi Lembut */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[560px] h-[420px] rounded-full bg-gradient-to-tr from-amber-400/20 via-pink-500/20 to-purple-600/20 dark:from-amber-500/15 dark:via-pink-500/20 dark:to-purple-600/20 blur-3xl" />
        <div className="absolute -bottom-36 left-1/2 -translate-x-1/2 w-[480px] h-[340px] rounded-full bg-gradient-to-tr from-purple-500/15 via-pink-500/15 to-amber-400/15 dark:from-purple-600/15 dark:via-pink-600/10 dark:to-amber-500/10 blur-3xl" />
      </div>

      {/* Bilah Kontrol Atas: Edit di Kiri Atas & Toggle Tema di Kanan Atas */}
      <header className="relative z-20 w-full flex items-center justify-between gap-3 px-4 pt-4 sm:fixed sm:inset-x-0 sm:top-0 sm:px-6 sm:pt-5 sm:pointer-events-none">
        <div className="flex items-center gap-2 sm:pointer-events-auto">
          {!isViewingForeignPage ? (
            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/80 dark:bg-zinc-900/75 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-100 shadow-sm hover:bg-white dark:hover:bg-zinc-800 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
            >
              <PenLine className="w-4 h-4 text-pink-500 shrink-0" strokeWidth={2} />
              <span>Edit Profil & Link</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleReturnToOwnBio}
              className="min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-white/80 dark:bg-zinc-900/75 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-100 shadow-sm hover:bg-white dark:hover:bg-zinc-800 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
            >
              <PenLine className="w-4 h-4 text-pink-500 shrink-0" strokeWidth={2} />
              <span>Kelola Bio Saya</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 sm:pointer-events-auto">
          {!user && authReady && (
            <button
              type="button"
              onClick={handleSignIn}
              className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl bg-white/80 dark:bg-zinc-900/75 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-xs sm:text-sm font-semibold text-zinc-800 dark:text-zinc-100 shadow-sm hover:bg-white dark:hover:bg-zinc-800 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
            >
              <LogIn className="w-4 h-4 text-zinc-600 dark:text-zinc-300 shrink-0" />
              <span>Masuk</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'
            }
            title={
              theme === 'dark' ? 'Beralih ke mode terang' : 'Beralih ke mode gelap'
            }
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-2xl bg-white/80 dark:bg-zinc-900/75 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-zinc-700 dark:text-zinc-200 shadow-sm hover:bg-white dark:hover:bg-zinc-800 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
          >
            {theme === 'dark' ? (
              <Sun className="w-5 h-5 text-amber-400" strokeWidth={1.9} />
            ) : (
              <Moon className="w-5 h-5 text-zinc-700" strokeWidth={1.9} />
            )}
          </button>
        </div>
      </header>

      {/* Container Utama Terpusat Max 480px */}
      <main className="relative z-10 w-full max-w-[480px] mx-auto px-4 pt-4 sm:pt-20 pb-20">
        <div className="rounded-3xl bg-white/55 dark:bg-zinc-900/45 backdrop-blur-xl border border-zinc-200/70 dark:border-white/10 shadow-xl shadow-zinc-950/5 dark:shadow-black/40 px-4 sm:px-6 pt-5 pb-6">
          {/* Bagian Profil */}
          <ProfileSection
            profile={bioData.profile}
            socials={bioData.socials}
            onCopyProfile={handleCopyProfile}
          />

          {/* Daftar Tautan Utama */}
          <section aria-label="Daftar tautan utama" className="space-y-3 mt-1">
            {bioData.links.length > 0 ? (
              bioData.links.map((link) => (
                <LinkCard
                  key={link.id}
                  link={link}
                  onCopySuccess={showToast}
                />
              ))
            ) : (
              <div className="py-10 px-4 text-center rounded-2xl border border-dashed border-zinc-300 dark:border-white/15 bg-white/40 dark:bg-zinc-900/30">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  Belum ada tautan yang ditampilkan.
                </p>
                {!isViewingForeignPage && (
                  <button
                    type="button"
                    onClick={() => setIsEditOpen(true)}
                    className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-zinc-900 dark:bg-white text-white dark:text-zinc-900 text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>Tambah Tautan</span>
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Footer Halus dengan Aksi Bagikan */}
          <footer className="mt-8 pt-5 border-t border-zinc-200/70 dark:border-white/10 flex items-center justify-between gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="truncate">
              @{bioData.profile.username.replace(/^@/, '') || 'username'}
            </span>
            <button
              type="button"
              onClick={handleCopyProfile}
              className="min-h-[36px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl hover:bg-zinc-900/5 dark:hover:bg-white/5 text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white font-medium transition-colors whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Salin Link Bio</span>
            </button>
          </footer>
        </div>
      </main>

      {/* Modal Panel Live Edit */}
      <EditModal
        isOpen={isEditOpen}
        data={bioData}
        user={user}
        isSyncing={isSyncing}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onCopyShareLink={handleCopyProfile}
        onChange={handleBioDataChange}
        onReset={handleResetDefault}
        onClose={() => setIsEditOpen(false)}
      />

      {/* Notifikasi Toast Bawah */}
      <Toast message={toastMessage} />
    </div>
  );
}
