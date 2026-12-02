import type { User } from 'firebase/auth';
import { Cloud, LogOut, RefreshCw } from 'lucide-react';
import type { CloudSyncStatus } from '../../types/qpi';

interface StorageStatusBlockProps {
  user: User | null;
  syncStatus: CloudSyncStatus;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onForceSync: () => Promise<void>;
  onSignOut: () => Promise<void>;
  subtext?: string;
}

export function StorageStatusBlock({
  user,
  syncStatus,
  authBusy,
  onSignIn,
  onForceSync,
  onSignOut,
  subtext = 'Nothing leaves this browser. Clear its data and your grades go too.',
}: StorageStatusBlockProps) {
  const statusText =
    syncStatus === 'syncing'
      ? 'Syncing to Google Cloud…'
      : syncStatus === 'error'
        ? 'Cloud sync needs attention'
        : 'Synced with your Google account';

  if (user) {
    return (
      <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-sm font-semibold text-[#0A2240] dark:text-slate-100">
              <Cloud className="w-4 h-4 text-[#003380] dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span>{statusText}</span>
            </div>
            <p className="mt-1 text-xs text-[#475569] dark:text-slate-400 truncate">
              {user.email || user.displayName}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void onForceSync()}
            disabled={syncStatus === 'syncing'}
            className="h-9 px-3.5 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Sync now</span>
          </button>
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="h-9 px-3.5 text-xs font-medium text-[#475569] dark:text-slate-300 hover:text-[#DC2626] dark:hover:text-rose-400 rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700 space-y-3">
      <div>
        <div className="text-sm font-semibold text-[#0A2240] dark:text-slate-100">
          Saved on this device
        </div>
        <p className="mt-1 text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
          {subtext}
        </p>
      </div>

      <button
        type="button"
        onClick={() => void onSignIn()}
        disabled={authBusy}
        className="h-9 px-4 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
      >
        <span>{authBusy ? 'Connecting…' : 'Sign in to keep them'}</span>
      </button>
    </div>
  );
}
