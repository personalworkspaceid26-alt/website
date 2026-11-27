import { BioPageData } from '../types/bio';

export const DEFAULT_AVATAR_URL =
  '/src/assets/images/creator_profile_avatar_1795786742267.jpg';

export const DEFAULT_BIO_DATA: BioPageData = {
  profile: {
    displayName: 'Nadia Larasati',
    username: 'nadialarasati',
    bio: 'Creative Director & Visual Storyteller. Berbagi kurasi desain, preset fotografi analog, serta panduan membangun personal brand.',
    avatarUrl: DEFAULT_AVATAR_URL,
    verified: true,
  },
  socials: {
    instagram: 'https://instagram.com/nadialarasati',
    tiktok: 'https://tiktok.com/@nadialarasati',
    youtube: 'https://youtube.com/@nadialarasati',
    whatsapp: 'https://wa.me/6281234567890',
    email: 'halo@nadialarasati.id',
  },
  links: [
    {
      id: 'link-1',
      title: 'Koleksi Preset & Template Edisi 2026',
      subtitle: 'Diskon 30% paket lengkap kreator & fotografer',
      url: 'https://nadialarasati.id/preset-2026',
      icon: 'sparkles',
      featured: true,
    },
    {
      id: 'link-2',
      title: 'Portofolio & Studi Kasus Desain',
      subtitle: 'Karya branding, editorial, dan arah kreatif terbaru',
      url: 'https://nadialarasati.id/portofolio',
      icon: 'camera',
      featured: false,
    },
    {
      id: 'link-3',
      title: 'Konsultasi Brand 1-on-1',
      subtitle: 'Jadwalkan sesi review visual selama 45 menit',
      url: 'https://nadialarasati.id/konsultasi',
      icon: 'calendar',
      featured: false,
    },
    {
      id: 'link-4',
      title: 'E-Book: Panduan Visual Instagram',
      subtitle: 'Strategi estetika feed dan storytelling organik',
      url: 'https://nadialarasati.id/ebook-visual',
      icon: 'book-open',
      featured: false,
    },
    {
      id: 'link-5',
      title: 'Rekomendasi Perlengkapan Studio',
      subtitle: 'Daftar kamera, lensa, dan lampu meja favorit',
      url: 'https://nadialarasati.id/perlengkapan',
      icon: 'shopping-bag',
      featured: false,
    },
  ],
};
