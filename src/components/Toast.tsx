import React from 'react';
import { CheckCircle2 } from 'lucide-react';

interface ToastProps {
  message: string | null;
}

export const Toast: React.FC<ToastProps> = ({ message }) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-6 left-1/2 -translate-x-1/2 z-50 pointer-events-none transition-all duration-200 ${
        message
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-3 scale-95'
      }`}
    >
      {message && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-zinc-900/95 dark:bg-zinc-100/95 text-white dark:text-zinc-900 backdrop-blur-md shadow-xl border border-white/10 dark:border-zinc-900/10 text-sm font-medium whitespace-nowrap">
          <CheckCircle2
            className="w-4 h-4 text-emerald-400 dark:text-emerald-600 shrink-0"
            strokeWidth={2.2}
          />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
};
