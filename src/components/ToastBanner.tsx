import { RotateCcw, X } from 'lucide-react';
import type { ToastState } from '../hooks/useToast';

interface ToastBannerProps {
  toast: ToastState | null;
  onUndo: () => void;
  onDismiss: () => void;
}

export function ToastBanner({ toast, onUndo, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 w-[min(360px,calc(100vw-2.5rem))] h-12 flex items-center justify-between gap-3 px-4 bg-[#0A2240] dark:bg-slate-800 dark:border dark:border-slate-700 text-white dark:text-slate-100 text-xs font-medium rounded-xl shadow-lg"
    >
      <span className="flex-1 min-w-0 truncate">{toast.message}</span>
      <div className="flex items-center gap-2 shrink-0">
        {toast.canUndo && (
          <button
            type="button"
            onClick={onUndo}
            title="Undo (Ctrl+Z)"
            className="h-7 px-2.5 bg-white dark:bg-blue-600 text-[#0A2240] dark:text-white rounded-md font-semibold hover:bg-slate-100 dark:hover:bg-blue-500 transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Undo</span>
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="w-7 h-7 inline-flex items-center justify-center text-white/70 hover:text-white rounded-md transition-colors shrink-0"
        >
          <X className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
