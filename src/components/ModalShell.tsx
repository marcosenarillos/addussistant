import { useEffect } from 'react';
import { ArrowLeft, X } from 'lucide-react';

interface ModalShellProps {
  title: string;
  labelledBy: string;
  onClose: () => void;
  onBack?: (() => void) | null;
  leading?: React.ReactNode;
  maxWidthClass?: string;
  bodySpacingClass?: string;
  children: React.ReactNode;
}

export function ModalShell({
  title,
  labelledBy,
  onClose,
  onBack,
  leading,
  maxWidthClass = 'max-w-md',
  bodySpacingClass = 'space-y-5',
  children,
}: ModalShellProps) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0A2240]/40 dark:bg-black/65 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        className={`${maxWidthClass} w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-xl p-6 ${bodySpacingClass} max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Go back"
                className="p-1.5 -ml-1.5 text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors shrink-0"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
            {leading}
            <h2
              id={labelledBy}
              className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100 text-balance"
            >
              {title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 -mr-1.5 text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {children}
      </div>
    </div>
  );
}
