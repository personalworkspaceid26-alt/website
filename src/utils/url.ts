import { SocialPlatform } from '../types/bio';

/**
 * Sanitizes external link URLs to allow only safe protocols (http, https, mailto, tel).
 * Returns null if the input is empty or uses an unsafe protocol like javascript: or data:.
 */
export function sanitizeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return null;
  }

  if (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:')
  ) {
    return trimmed;
  }

  if (trimmed.includes('@') && !trimmed.includes('/') && !trimmed.includes(' ')) {
    return `mailto:${trimmed}`;
  }

  return `https://${trimmed}`;
}

/**
 * Normalizes social link inputs (handles raw usernames, phone numbers, emails, or full URLs).
 */
export function formatSocialHref(platform: SocialPlatform, value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('vbscript:')
  ) {
    return null;
  }

  if (platform === 'email') {
    const cleanEmail = trimmed.replace(/^mailto:/i, '').trim();
    return cleanEmail ? `mailto:${cleanEmail}` : null;
  }

  if (platform === 'whatsapp') {
    if (lower.startsWith('http://') || lower.startsWith('https://')) {
      return trimmed;
    }
    const digits = trimmed.replace(/[^\d]/g, '');
    if (!digits) return null;
    const normalizedDigits = digits.startsWith('0')
      ? `62${digits.slice(1)}`
      : digits;
    return `https://wa.me/${normalizedDigits}`;
  }

  if (lower.startsWith('http://') || lower.startsWith('https://')) {
    return trimmed;
  }

  const handle = trimmed.replace(/^@/, '');
  if (!handle) return null;

  switch (platform) {
    case 'instagram':
      return `https://instagram.com/${handle}`;
    case 'tiktok':
      return `https://tiktok.com/@${handle}`;
    case 'youtube':
      return `https://youtube.com/@${handle}`;
    default:
      return `https://${handle}`;
  }
}

/**
 * Validates avatar image sources (allows relative /src/assets paths, http(s) URLs, or image Data URLs).
 */
export function sanitizeAvatarSrc(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();
  if (
    trimmed.startsWith('/') ||
    lower.startsWith('https://') ||
    lower.startsWith('http://') ||
    lower.startsWith('data:image/')
  ) {
    return trimmed;
  }

  return null;
}

/**
 * Copies text to clipboard with fallback for restricted iframe contexts.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback below
    }
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}
