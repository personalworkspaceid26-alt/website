import React, { useEffect, useState } from 'react';
import { Copy } from 'lucide-react';
import { ProfileData, SocialLinks, SocialPlatform } from '../types/bio';
import { formatSocialHref, sanitizeAvatarSrc } from '../utils/url';
import { SocialIcon, VerifiedBadge } from './Icons';

interface ProfileSectionProps {
  profile: ProfileData;
  socials: SocialLinks;
  onCopyProfile: () => void;
}

const SOCIAL_META: { key: SocialPlatform; label: string }[] = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'email', label: 'Email' },
];

export const ProfileSection: React.FC<ProfileSectionProps> = ({
  profile,
  socials,
  onCopyProfile,
}) => {
  const [imgError, setImgError] = useState(false);
  const safeAvatar = sanitizeAvatarSrc(profile.avatarUrl);

  useEffect(() => {
    setImgError(false);
  }, [profile.avatarUrl]);

  const initials = profile.displayName
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'BK';

  const cleanUsername = profile.username.replace(/^@/, '').trim() || 'username';

  const activeSocials = SOCIAL_META.map((item) => ({
    ...item,
    href: formatSocialHref(item.key, socials[item.key] || ''),
  })).filter((item): item is { key: SocialPlatform; label: string; href: string } =>
    Boolean(item.href)
  );

  return (
    <section className="flex flex-col items-center text-center pt-3 pb-6">
      {/* Foto Profil Bulat dengan Bingkai Gradasi Instagram */}
      <div className="relative mb-4">
        <div className="p-[3px] rounded-full bg-gradient-to-tr from-amber-500 via-pink-500 to-purple-600 shadow-lg shadow-pink-500/20">
          <div className="p-[3px] rounded-full bg-zinc-50 dark:bg-zinc-950 transition-colors duration-200">
            <div className="w-24 h-24 rounded-full overflow-hidden bg-zinc-200 dark:bg-zinc-800 flex items-center justify-center">
              {safeAvatar && !imgError ? (
                <img
                  src={safeAvatar}
                  alt={`Foto profil ${profile.displayName || cleanUsername}`}
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-2xl font-bold tracking-tight text-zinc-600 dark:text-zinc-300 select-none">
                  {initials}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Nama Tampilan & Verified Badge */}
      <div className="flex items-center justify-center gap-1.5 max-w-full px-2">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50 truncate">
          {profile.displayName.trim() || 'Nama Kreator'}
        </h1>
        {profile.verified && (
          <span className="shrink-0 inline-flex items-center" title="Terverifikasi">
            <VerifiedBadge className="w-5 h-5" />
          </span>
        )}
      </div>

      {/* Username & Salin Tautan Profil */}
      <button
        type="button"
        onClick={onCopyProfile}
        className="mt-1 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-900/5 dark:hover:bg-white/5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
        title="Salin tautan profil"
      >
        <span>@{cleanUsername}</span>
        <Copy className="w-3.5 h-3.5 opacity-75" strokeWidth={1.85} />
      </button>

      {/* Bio Singkat */}
      {profile.bio.trim() && (
        <p className="mt-3 max-w-[38ch] text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
          {profile.bio}
        </p>
      )}

      {/* Baris Ikon Media Sosial Cepat */}
      {activeSocials.length > 0 && (
        <nav
          aria-label="Tautan media sosial"
          className="mt-5 flex flex-wrap items-center justify-center gap-2.5"
        >
          {activeSocials.map((social) => (
            <a
              key={social.key}
              href={social.href}
              target={social.key === 'email' ? undefined : '_blank'}
              rel={social.key === 'email' ? undefined : 'noopener noreferrer'}
              aria-label={social.label}
              title={social.label}
              className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl bg-white/75 dark:bg-zinc-900/65 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-zinc-700 dark:text-zinc-200 hover:text-pink-600 dark:hover:text-pink-400 hover:border-pink-400/50 dark:hover:border-pink-500/40 hover:-translate-y-0.5 active:scale-95 transition-all duration-200 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
            >
              <SocialIcon platform={social.key} className="w-5 h-5" />
            </a>
          ))}
        </nav>
      )}
    </section>
  );
};
