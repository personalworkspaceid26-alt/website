export type ThemeMode = 'dark' | 'light';

export type LinkIconKey =
  | 'globe'
  | 'shopping-bag'
  | 'camera'
  | 'book-open'
  | 'video'
  | 'music'
  | 'coffee'
  | 'calendar'
  | 'sparkles'
  | 'gift'
  | 'file-text'
  | 'map-pin';

export type SocialPlatform =
  | 'instagram'
  | 'tiktok'
  | 'youtube'
  | 'whatsapp'
  | 'email';

export interface ProfileData {
  displayName: string;
  username: string;
  bio: string;
  avatarUrl: string;
  verified: boolean;
}

export type SocialLinks = Record<SocialPlatform, string>;

export interface BioLinkItem {
  id: string;
  title: string;
  subtitle: string;
  url: string;
  icon: LinkIconKey;
  featured: boolean;
}

export interface BioPageData {
  profile: ProfileData;
  socials: SocialLinks;
  links: BioLinkItem[];
}
