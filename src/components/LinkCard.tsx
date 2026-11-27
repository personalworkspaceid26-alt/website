import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { BioLinkItem } from '../types/bio';
import { copyToClipboard, sanitizeHref } from '../utils/url';
import { LinkIcon } from './Icons';

interface LinkCardProps {
  link: BioLinkItem;
  onCopySuccess: (message: string) => void;
}

export const LinkCard: React.FC<LinkCardProps> = ({ link, onCopySuccess }) => {
  const [copied, setCopied] = useState(false);
  const safeUrl = sanitizeHref(link.url);

  const handleCopy = async (e: React.MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();

    const textToCopy = safeUrl || link.url.trim();
    if (!textToCopy) {
      onCopySuccess('Tautan belum memiliki alamat URL.');
      return;
    }

    const ok = await copyToClipboard(textToCopy);
    if (ok) {
      setCopied(true);
      onCopySuccess('Tautan berhasil disalin!');
      window.setTimeout(() => setCopied(false), 1800);
    } else {
      onCopySuccess('Gagal menyalin tautan.');
    }
  };

  const handleCardClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (!safeUrl) {
      e.preventDefault();
      onCopySuccess('Alamat URL tautan belum valid.');
    }
  };

  if (link.featured) {
    return (
      <a
        href={safeUrl || '#'}
        target={safeUrl ? '_blank' : undefined}
        rel={safeUrl ? 'noopener noreferrer' : undefined}
        onClick={handleCardClick}
        className="group relative flex items-center gap-3.5 p-3.5 rounded-2xl overflow-hidden bg-gradient-to-r from-amber-500 via-pink-500 to-purple-600 text-white shadow-lg shadow-pink-500/25 hover:shadow-xl hover:shadow-pink-500/30 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-400 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-zinc-950"
      >
        {/* Kilau Halus (Shimmer Sweep) */}
        <span
          aria-hidden="true"
          className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
        />

        {/* Ikon Kiri */}
        <div className="relative z-10 w-11 h-11 shrink-0 rounded-xl bg-white/20 backdrop-blur-sm border border-white/25 flex items-center justify-center text-white">
          <LinkIcon iconKey={link.icon} className="w-5 h-5" />
        </div>

        {/* Konten Teks Tengah */}
        <div className="relative z-10 flex-1 min-w-0 text-left">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[15px] leading-snug truncate">
              {link.title.trim() || 'Tautan Unggulan'}
            </span>
            <ExternalLink
              className="w-3.5 h-3.5 shrink-0 opacity-0 -translate-x-1 group-hover:opacity-85 group-hover:translate-x-0 transition-all duration-200"
              strokeWidth={2}
            />
          </div>
          {link.subtitle.trim() && (
            <p className="mt-0.5 text-xs text-white/85 truncate">
              {link.subtitle}
            </p>
          )}
        </div>

        {/* Tombol Salin Link di Sisi Kanan */}
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Salin tautan ${link.title}`}
          title="Salin tautan"
          className="relative z-10 min-h-[42px] min-w-[42px] shrink-0 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          {copied ? (
            <Check className="w-4 h-4" strokeWidth={2.2} />
          ) : (
            <Copy className="w-4 h-4" strokeWidth={1.9} />
          )}
        </button>
      </a>
    );
  }

  return (
    <a
      href={safeUrl || '#'}
      target={safeUrl ? '_blank' : undefined}
      rel={safeUrl ? 'noopener noreferrer' : undefined}
      onClick={handleCardClick}
      className="group relative flex items-center gap-3.5 p-3.5 rounded-2xl bg-white/75 dark:bg-zinc-900/60 backdrop-blur-md border border-zinc-200/80 dark:border-white/10 text-zinc-900 dark:text-zinc-100 shadow-sm hover:bg-white/95 dark:hover:bg-zinc-800/75 hover:border-zinc-300 dark:hover:border-white/20 hover:-translate-y-0.5 active:scale-[0.99] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
    >
      {/* Ikon Kiri */}
      <div className="w-11 h-11 shrink-0 rounded-xl bg-zinc-100 dark:bg-white/5 border border-zinc-200/70 dark:border-white/10 flex items-center justify-center text-zinc-700 dark:text-zinc-200 group-hover:text-pink-600 dark:group-hover:text-pink-400 transition-colors">
        <LinkIcon iconKey={link.icon} className="w-5 h-5" />
      </div>

      {/* Konten Teks Tengah */}
      <div className="flex-1 min-w-0 text-left">
        <div className="flex items-center gap-1.5">
          <span className="font-semibold text-[15px] leading-snug text-zinc-900 dark:text-zinc-50 truncate">
            {link.title.trim() || 'Tautan Tanpa Judul'}
          </span>
          <ExternalLink
            className="w-3.5 h-3.5 shrink-0 text-zinc-400 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200"
            strokeWidth={2}
          />
        </div>
        {link.subtitle.trim() && (
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 truncate">
            {link.subtitle}
          </p>
        )}
      </div>

      {/* Tombol Salin Link di Sisi Kanan */}
      <button
        type="button"
        onClick={handleCopy}
        aria-label={`Salin tautan ${link.title}`}
        title="Salin tautan"
        className="min-h-[42px] min-w-[42px] shrink-0 rounded-xl bg-zinc-100/80 dark:bg-white/5 hover:bg-zinc-200/80 dark:hover:bg-white/10 border border-zinc-200/60 dark:border-white/10 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:text-zinc-900 dark:hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pink-500"
      >
        {copied ? (
          <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" strokeWidth={2.2} />
        ) : (
          <Copy className="w-4 h-4" strokeWidth={1.9} />
        )}
      </button>
    </a>
  );
};
