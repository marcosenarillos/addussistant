import type { User } from 'firebase/auth';
import { Moon, Sun, Trash2 } from 'lucide-react';
import type { ThemeMode } from '../../hooks/useTheme';
import type { CloudSyncStatus } from '../../types/qpi';
import { ModalShell } from '../ModalShell';
import type { UtilityModalType } from '../TopBar';
import { StorageStatusBlock } from './StorageStatusBlock';

interface SettingsModalProps {
  onClose: () => void;
  onNavigateModal: (next: UtilityModalType, trackBack?: boolean) => void;
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  user: User | null;
  syncStatus: CloudSyncStatus;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onForceSync: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function SettingsModal({
  onClose,
  onNavigateModal,
  theme,
  onSetTheme,
  user,
  syncStatus,
  authBusy,
  onSignIn,
  onForceSync,
  onSignOut,
}: SettingsModalProps) {
  return (
    <ModalShell title="Settings" labelledBy="settings-modal-title" onClose={onClose}>
      {/* Appearance */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-400">
          Appearance
        </div>
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-xl">
          <button
            type="button"
            onClick={() => onSetTheme('light')}
            aria-pressed={theme === 'light'}
            className={`h-9 px-3 text-xs font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 ${
              theme === 'light'
                ? 'bg-white text-[#0A2240] shadow-xs border border-[#E2E8F0]'
                : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
            }`}
          >
            <Sun className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Light</span>
          </button>

          <button
            type="button"
            onClick={() => onSetTheme('dark')}
            aria-pressed={theme === 'dark'}
            className={`h-9 px-3 text-xs font-medium rounded-lg transition-colors inline-flex items-center justify-center gap-2 ${
              theme === 'dark'
                ? 'bg-slate-900 text-white shadow-xs border border-slate-700'
                : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
            }`}
          >
            <Moon className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Dark</span>
          </button>
        </div>
      </div>

      {/* Your grades */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-400">
          Your grades
        </div>
        <StorageStatusBlock
          user={user}
          syncStatus={syncStatus}
          authBusy={authBusy}
          onSignIn={onSignIn}
          onForceSync={onForceSync}
          onSignOut={onSignOut}
          subtext="Nothing leaves this browser. Clear its data and they go too."
        />
      </div>

      {/* Erase */}
      <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800">
        <button
          type="button"
          onClick={() => onNavigateModal('erase', true)}
          className="text-xs font-medium text-[#DC2626] dark:text-rose-400 hover:underline inline-flex items-center gap-1.5"
        >
          <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Erase all information on this device</span>
        </button>
      </div>
    </ModalShell>
  );
}
