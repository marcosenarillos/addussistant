import type { User } from 'firebase/auth';
import {
  Mail,
  MessageSquare,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import type { CloudSyncStatus } from '../../types/qpi';
import { ModalShell } from '../ModalShell';
import { FEEDBACK_FORM_URL } from '../PrivacyTermsContent';
import type { UtilityModalType } from '../TopBar';
import { StorageStatusBlock } from './StorageStatusBlock';

interface HelpModalProps {
  onClose: () => void;
  onNavigateModal: (next: UtilityModalType, trackBack?: boolean) => void;
  user: User | null;
  syncStatus: CloudSyncStatus;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onForceSync: () => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function HelpModal({
  onClose,
  onNavigateModal,
  user,
  syncStatus,
  authBusy,
  onSignIn,
  onForceSync,
  onSignOut,
}: HelpModalProps) {
  return (
    <ModalShell title="Stuck on something?" labelledBy="help-modal-title" onClose={onClose}>
      <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
        I&apos;m Marco, an AdDU student like you, and this is a side project of mine. There&rsquo;s no support team, just me reading these personally. If something looks off, have suggestions or any comments, contact me and I&rsquo;ll take a look.
      </p>

      {/* Contact & Feedback Actions */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <a
          href="mailto:marcosenarillos@gmail.com?subject=AdDUssistant%20Feedback"
          className="h-10 px-4 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Email Me</span>
        </a>

        <a
          href={FEEDBACK_FORM_URL}
          target="_blank"
          rel="noreferrer"
          className="h-10 px-4 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-700 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
        >
          <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>Feedback Form</span>
        </a>
      </div>

      {/* Storage Status */}
      <StorageStatusBlock
        user={user}
        syncStatus={syncStatus}
        authBusy={authBusy}
        onSignIn={onSignIn}
        onForceSync={onForceSync}
        onSignOut={onSignOut}
        subtext="Nothing leaves this browser. Clear its data and your grades go too."
      />

      {/* Footer Links */}
      <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2.5">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <button
            type="button"
            onClick={() => onNavigateModal('privacy', true)}
            className="text-xs font-medium text-[#475569] dark:text-slate-300 hover:text-[#0A2240] dark:hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Privacy &amp; Terms</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigateModal('about', true)}
            className="text-xs font-medium text-[#475569] dark:text-slate-300 hover:text-[#0A2240] dark:hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <UserIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Who made this</span>
          </button>
        </div>

        <div>
          <button
            type="button"
            onClick={() => onNavigateModal('erase', true)}
            className="text-xs font-medium text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Erase all information on this device</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
