import React from 'react';
import {
  BookOpen,
  Calendar,
  Camera,
  Coffee,
  FileText,
  Gift,
  Globe,
  Instagram,
  Mail,
  MapPin,
  Music,
  ShoppingBag,
  Sparkles,
  Video,
  Youtube,
} from 'lucide-react';
import { LinkIconKey, SocialPlatform } from '../types/bio';

export interface LinkIconOption {
  key: LinkIconKey;
  label: string;
}

export const LINK_ICON_OPTIONS: LinkIconOption[] = [
  { key: 'globe', label: 'Situs Web' },
  { key: 'sparkles', label: 'Unggulan' },
  { key: 'shopping-bag', label: 'Toko' },
  { key: 'camera', label: 'Portofolio' },
  { key: 'book-open', label: 'E-Book' },
  { key: 'video', label: 'Video' },
  { key: 'music', label: 'Musik' },
  { key: 'calendar', label: 'Jadwal' },
  { key: 'coffee', label: 'Traktir' },
  { key: 'gift', label: 'Promo' },
  { key: 'file-text', label: 'Artikel' },
  { key: 'map-pin', label: 'Lokasi' },
];

export function LinkIcon({
  iconKey,
  className = 'w-5 h-5',
}: {
  iconKey: LinkIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case 'shopping-bag':
      return <ShoppingBag className={className} strokeWidth={1.85} />;
    case 'camera':
      return <Camera className={className} strokeWidth={1.85} />;
    case 'book-open':
      return <BookOpen className={className} strokeWidth={1.85} />;
    case 'video':
      return <Video className={className} strokeWidth={1.85} />;
    case 'music':
      return <Music className={className} strokeWidth={1.85} />;
    case 'coffee':
      return <Coffee className={className} strokeWidth={1.85} />;
    case 'calendar':
      return <Calendar className={className} strokeWidth={1.85} />;
    case 'sparkles':
      return <Sparkles className={className} strokeWidth={1.85} />;
    case 'gift':
      return <Gift className={className} strokeWidth={1.85} />;
    case 'file-text':
      return <FileText className={className} strokeWidth={1.85} />;
    case 'map-pin':
      return <MapPin className={className} strokeWidth={1.85} />;
    case 'globe':
    default:
      return <Globe className={className} strokeWidth={1.85} />;
  }
}

export function SocialIcon({
  platform,
  className = 'w-5 h-5',
}: {
  platform: SocialPlatform;
  className?: string;
}) {
  switch (platform) {
    case 'instagram':
      return <Instagram className={className} strokeWidth={1.85} />;
    case 'youtube':
      return <Youtube className={className} strokeWidth={1.85} />;
    case 'email':
      return <Mail className={className} strokeWidth={1.85} />;
    case 'tiktok':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M9 12a4 4 0 1 0 4 4V4a5 5 0 0 0 5 5" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.85}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
  }
}

export function VerifiedBadge({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      role="img"
      aria-label="Akun terverifikasi"
    >
      <circle cx="12" cy="12" r="10" fill="#0095F6" />
      <path
        d="M8.5 12.2l2.3 2.3 4.8-5.1"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
