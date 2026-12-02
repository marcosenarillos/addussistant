import type { User } from 'firebase/auth';
import { Check } from 'lucide-react';
import { auth } from '../../lib/firebase';
import type { CloudSyncStatus } from '../../types/qpi';
import { ModalShell } from '../ModalShell';
import type { UtilityModalType } from '../TopBar';
import { StorageStatusBlock } from './StorageStatusBlock';

interface AccountModalProps {
  onClose: () => void;
  onNavigateModal: (next: UtilityModalType, trackBack?: boolean) => void;
  user: User | null;
  syncStatus: CloudSyncStatus;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onForceSync: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

const SIGN_IN_BENEFITS = [
  'Kept up to date as you type',
  'Same figures on every device',
  'Only you can see them',
];

export function AccountModal({
  onClose,
  onNavigateModal,
  user,
  syncStatus,
  authBusy,
  onSignIn,
  onForceSync,
  onSignOut,
}: AccountModalProps) {
  if (user) {
    return (
      <ModalShell title="Your Google account" labelledBy="account-modal-title" onClose={onClose}>
        <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
          Your AdDUssistant roadmap, grades, schedule, tardiness tracker, and backlogs sync automatically with your private Google Cloud account.
        </p>

        <StorageStatusBlock
          user={user}
          syncStatus={syncStatus}
          authBusy={authBusy}
          onSignIn={onSignIn}
          onForceSync={onForceSync}
          onSignOut={onSignOut}
        />

        <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigateModal('privacy', true)}
            className="text-xs font-medium text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-white underline underline-offset-4 transition-colors"
          >
            Privacy &amp; Terms (what&apos;s stored)
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 text-xs font-medium text-[#0A2240] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
          >
            Done
          </button>
        </div>
      </ModalShell>
    );
  }

  return (
    <ModalShell
      title="Sign in so your grades stick around."
      labelledBy="account-modal-title"
      onClose={onClose}
    >
      <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
        Right now they only live in this browser. Sign in and they are kept with your account, so they open on any device you use.
      </p>

      <ul className="space-y-2.5 text-sm text-[#0A2240] dark:text-slate-200">
        {SIGN_IN_BENEFITS.map((point) => (
          <li key={point} className="flex items-center gap-2.5">
            <Check
              className="w-4 h-4 text-[#059669] dark:text-emerald-400 shrink-0"
              aria-hidden="true"
            />
            <span>{point}</span>
          </li>
        ))}
      </ul>

      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={async () => {
            await onSignIn();
            if (auth.currentUser) {
              onClose();
            }
          }}
          disabled={authBusy}
          className="w-full h-11 px-4 text-sm font-semibold text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
        >
          <span>{authBusy ? 'Connecting to Google…' : 'Continue with Google'}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="w-full h-10 px-4 text-xs font-medium text-[#475569] dark:text-slate-300 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:text-[#0A2240] dark:hover:text-white transition-colors"
        >
          Not now, keep them on this device
        </button>
      </div>

      <div className="pt-2 text-center">
        <button
          type="button"
          onClick={() => onNavigateModal('privacy', true)}
          className="text-xs font-medium text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-white underline underline-offset-4 transition-colors"
        >
          Privacy &amp; Terms (what&apos;s stored)
        </button>
      </div>
    </ModalShell>
  );
}
