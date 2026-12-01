import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Cloud,
  ExternalLink,
  Github,
  Linkedin,
  LogOut,
  Mail,
  MessageSquare,
  Moon,
  RefreshCw,
  ShieldCheck,
  Sun,
  Trash2,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { CloudSyncStatus } from '../types/qpi';
import type { UtilityModalType } from './TopBar';

// Static feedback form placeholder — swap in your live Google Form URL anytime
const FEEDBACK_FORM_URL = '';

interface UtilityModalsProps {
  activeModal: UtilityModalType;
  previousModal: UtilityModalType;
  onNavigateModal: (next: UtilityModalType, trackBack?: boolean) => void;
  onBack: () => void;
  onClose: () => void;
  theme: ThemeMode;
  onSetTheme: (theme: ThemeMode) => void;
  user: User | null;
  syncStatus: CloudSyncStatus;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onForceSync: () => Promise<void>;
  onEraseAllLocalData: () => Promise<void>;
}

function ModalShell({
  title,
  labelledBy,
  onClose,
  onBack,
  maxWidthClass = 'max-w-md',
  children,
}: {
  title: string;
  labelledBy: string;
  onClose: () => void;
  onBack?: (() => void) | null;
  maxWidthClass?: string;
  children: React.ReactNode;
}) {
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
        className={`${maxWidthClass} w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-xl p-6 space-y-5 max-h-[90vh] overflow-y-auto`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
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

function StorageStatusBlock({
  user,
  syncStatus,
  authBusy,
  onSignIn,
  onForceSync,
  onSignOut,
  subtext = 'Nothing leaves this browser. Clear its data and your grades go too.',
}: {
  user: User | null;
  syncStatus: CloudSyncStatus;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onForceSync: () => Promise<void>;
  onSignOut: () => Promise<void>;
  subtext?: string;
}) {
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

export function UtilityModals({
  activeModal,
  previousModal,
  onNavigateModal,
  onBack,
  onClose,
  theme,
  onSetTheme,
  user,
  syncStatus,
  authBusy,
  onSignIn,
  onSignOut,
  onForceSync,
  onEraseAllLocalData,
}: UtilityModalsProps) {
  const [feedbackNotice, setFeedbackNotice] = useState(false);
  const [erasing, setErasing] = useState(false);

  useEffect(() => {
    setFeedbackNotice(false);
  }, [activeModal]);

  useEffect(() => {
    if (!activeModal) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeModal, onClose]);

  if (!activeModal) return null;

  if (activeModal === 'help') {
    return (
      <ModalShell title="Stuck on something?" labelledBy="help-modal-title" onClose={onClose}>
        <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
          I&apos;m Marco, an AdDU student like you, and this is a side project of mine. There&rsquo;s no support team, just me reading these personally. If something looks off, have suggestions or any comments, contact me and I&rsquo;ll take a look.
        </p>

        {/* Contact & Feedback Actions */}
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href="mailto:marcosenarillos@gmail.com?subject=AdDUssistant%20Feedback"
              className="h-10 px-4 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Email Me</span>
            </a>

            {FEEDBACK_FORM_URL ? (
              <a
                href={FEEDBACK_FORM_URL}
                target="_blank"
                rel="noreferrer"
                className="h-10 px-4 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-700 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Feedback Form</span>
              </a>
            ) : (
              <button
                type="button"
                onClick={() => setFeedbackNotice((prev) => !prev)}
                className="h-10 px-4 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-700 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Feedback Form</span>
              </button>
            )}
          </div>

          {feedbackNotice && !FEEDBACK_FORM_URL && (
            <p className="text-xs text-[#475569] dark:text-slate-400 px-1">
              Google Form link placeholder — email{' '}
              <a
                href="mailto:marcosenarillos@gmail.com"
                className="underline text-[#003380] dark:text-blue-400"
              >
                marcosenarillos@gmail.com
              </a>{' '}
              for feedback in the meantime.
            </p>
          )}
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
              <span>What&rsquo;s stored</span>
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

  if (activeModal === 'account') {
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
              What&apos;s stored, and what isn&apos;t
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
          {[
            'Kept up to date as you type',
            'The same figures on your phone and your laptop',
            'Only you can see them',
          ].map((point) => (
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
              onClose();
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
            What&apos;s stored, and what isn&apos;t
          </button>
        </div>
      </ModalShell>
    );
  }

  if (activeModal === 'settings') {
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

  if (activeModal === 'privacy') {
    return (
      <ModalShell
        title="What's stored, and what isn't"
        labelledBy="privacy-modal-title"
        onClose={onClose}
        onBack={previousModal ? onBack : null}
      >
        <div className="space-y-4 text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
          <p>
            By default, AdDUssistant keeps everything inside your browser&apos;s local storage so nothing is sent anywhere while you explore or edit your roadmap.
          </p>

          <div className="space-y-2.5 text-xs">
            <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700 space-y-1">
              <div className="font-semibold text-[#0A2240] dark:text-slate-100">
                Stored on your device
              </div>
              <p className="text-[#475569] dark:text-slate-400">
                Selected AdDU curriculum, entered letter grades, weekly class schedule, tardiness tracker counts, backlogs, prerequisite overrides, and theme preference.
              </p>
            </div>

            <div className="p-3.5 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700 space-y-1">
              <div className="font-semibold text-[#0A2240] dark:text-slate-100">
                When you sign in with Google
              </div>
              <p className="text-[#475569] dark:text-slate-400">
                Your workspace syncs privately to your own authenticated Firebase account so your figures match across devices. No one else can read or edit your records.
              </p>
            </div>
          </div>

          <p className="text-xs text-[#475569] dark:text-slate-400">
            Privacy details and full terms will be expanded here soon.
          </p>
        </div>
      </ModalShell>
    );
  }

  if (activeModal === 'about') {
    return (
      <ModalShell
        title="Who made this"
        labelledBy="about-modal-title"
        onClose={onClose}
        onBack={previousModal ? onBack : null}
        maxWidthClass="max-w-lg"
      >
        <div className="space-y-4">
          <div className="flex flex-col-reverse sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="space-y-1.5 min-w-0 flex-1">
              <h1 className="text-base font-bold text-[#0A2240] dark:text-slate-100">
                Marco Senarillos
              </h1>
              <h3 className="text-xs text-[#0A2240] dark:text-slate-400">
                CS Student at Ateneo de Davao University
              </h3>
              <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed pt-1">
                Hey, I'm Marco. I made AdDUssistant because I was once a confused freshie like you, and kept wishing there was a place I could organize all my academic material and work. Like most of my projects, I run it alone. I'm usually building something new, so follow along if you want to see what's next.
              </p>
            </div>

            <div className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800">
              <img
                src="/assets/aistudio/image_b307cc97.png"
                alt="Marco Senarillos"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="space-y-2">
            <a
              href="mailto:marcosenarillos@gmail.com"
              className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 hover:border-[#003380] dark:hover:border-blue-500 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-[#003380] dark:text-blue-400 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#0A2240] dark:text-slate-100">
                    Email
                  </div>
                  <div className="text-xs font-mono text-[#475569] dark:text-slate-400 truncate">
                    marcosenarillos@gmail.com
                  </div>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
            </a>

            <a
              href="https://github.com/marcosenarillos"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 hover:border-[#003380] dark:hover:border-blue-500 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Github className="w-4 h-4 text-[#003380] dark:text-blue-400 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#0A2240] dark:text-slate-100">
                    GitHub
                  </div>
                  <div className="text-xs font-mono text-[#475569] dark:text-slate-400 truncate">
                    github.com/marcosenarillos
                  </div>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
            </a>

            <a
              href="https://www.linkedin.com/in/marco-senarillos/"
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between gap-3 p-3 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/80 hover:border-[#003380] dark:hover:border-blue-500 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Linkedin className="w-4 h-4 text-[#003380] dark:text-blue-400 shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#0A2240] dark:text-slate-100">
                    LinkedIn
                  </div>
                  <div className="text-xs font-mono text-[#475569] dark:text-slate-400 truncate">
                    linkedin.com/in/marco-senarillos
                  </div>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </ModalShell>
    );
  }

  // activeModal === 'erase'
  return (
    <ModalShell
      title="Erase all information on this device?"
      labelledBy="erase-modal-title"
      onClose={onClose}
      onBack={previousModal ? onBack : null}
    >
      <div className="space-y-4">
        <p className="text-sm text-[#475569] dark:text-slate-300 leading-relaxed">
          This will permanently wipe all locally saved AdDUssistant information on this browser—including your entered grades, custom roadmap edits, class schedule, tardiness tracker counts, backlogs, and prerequisite overrides.
        </p>

        {user && (
          <p className="text-xs text-[#475569] dark:text-slate-400 p-3 rounded-lg bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">
            You are currently signed in. Clearing this device will also sign you out here so your saved Google Cloud backup is not overwritten.
          </p>
        )}

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 text-xs font-medium text-[#475569] dark:text-slate-300 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={erasing}
            onClick={async () => {
              setErasing(true);
              try {
                await onEraseAllLocalData();
                onClose();
              } finally {
                setErasing(false);
              }
            }}
            className="h-10 px-4 text-xs font-semibold text-white bg-[#DC2626] hover:bg-red-700 disabled:opacity-60 rounded-lg transition-colors"
          >
            {erasing ? 'Erasing…' : 'Yes, erase all information'}
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
