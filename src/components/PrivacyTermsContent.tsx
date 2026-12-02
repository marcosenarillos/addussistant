import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowUpRight,
  Cloud,
  HardDrive,
  LogOut,
  Mail,
  MessageSquare,
  Trash2,
  UserX,
} from 'lucide-react';
import type { CloudSyncStatus } from '../types/qpi';

export const PRIVACY_LAST_UPDATED = 'December 2, 2026';
export const FEEDBACK_FORM_URL = 'https://forms.gle/p5amTPddqMxmWzk4A';
export const CONTACT_EMAIL = 'marcosenarillos@gmail.com';

interface PrivacySectionLink {
  id: string;
  label: string;
}

const SECTION_LINKS: PrivacySectionLink[] = [
  { id: 'without-account', label: 'Using without an account' },
  { id: 'when-signed-in', label: 'When you sign in' },
  { id: 'feedback-contact', label: 'Feedback' },
  { id: 'what-it-does-not-do', label: 'What it does not do' },
  { id: 'who-can-access', label: 'Who can access your data' },
  { id: 'where-stored', label: 'Where your data is stored' },
  { id: 'storage-cookies', label: 'Cookies & local storage' },
  { id: 'deleting-data', label: 'Deleting your data' },
  { id: 'security-terms', label: 'Security & terms' },
  { id: 'questions', label: 'Questions' },
];

export interface PrivacyTermsContentProps {
  mode: 'page' | 'modal';
  user: User | null;
  syncStatus: CloudSyncStatus;
  authBusy: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenEraseDeviceModal: () => void;
  onDeleteAccountAndCloudData: () => Promise<void>;
  onOpenFullPage?: () => void;
}

export function PrivacyTermsContent({
  mode,
  user,
  syncStatus,
  authBusy,
  onSignIn,
  onSignOut,
  onOpenEraseDeviceModal,
  onDeleteAccountAndCloudData,
  onOpenFullPage,
}: PrivacyTermsContentProps) {
  const [confirmingDeleteAccount, setConfirmingDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setConfirmingDeleteAccount(false);
    setDeleteError(null);
  }, [user]);

  const scrollToSection = (sectionId: string) => {
    const root = containerRef.current;
    if (!root) return;
    const el = root.querySelector<HTMLElement>(`[data-privacy-section="${sectionId}"]`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleConfirmDeleteAccount = async () => {
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      await onDeleteAccountAndCloudData();
      setConfirmingDeleteAccount(false);
    } catch (error) {
      const code = (error as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setDeleteError(
          'Google verification was cancelled before completing account deletion. Try again when ready.',
        );
      } else {
        setDeleteError(
          'Could not finish deleting your account right now. Please try signing in again or contact Marco.',
        );
      }
    } finally {
      setDeletingAccount(false);
    }
  };

  const statusCard = (
    <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/90 space-y-2.5">
      <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2240] dark:text-slate-100">
        {user ? (
          <Cloud className="w-4 h-4 text-[#003380] dark:text-blue-400 shrink-0" aria-hidden="true" />
        ) : (
          <HardDrive className="w-4 h-4 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
        )}
        <span>
          {user
            ? syncStatus === 'syncing'
              ? 'Syncing with Google Cloud'
              : syncStatus === 'error'
                ? 'Cloud sync needs attention'
                : 'Signed in · Cloud sync active'
            : 'Browser-only mode · Not signed in'}
        </span>
      </div>
      <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
        {user
          ? `Signed in as ${user.email || user.displayName || 'Google user'}. Your roadmap and term tools are saved locally and backed up to your private Firestore space.`
          : 'Everything stays on this browser only. Nothing leaves your device unless you sign in with Google.'}
      </p>
      <div className="pt-1 flex flex-wrap items-center gap-2">
        {user ? (
          <button
            type="button"
            onClick={() => void onSignOut()}
            className="h-8 px-3 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void onSignIn()}
            disabled={authBusy}
            className="h-8 px-3 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-60 transition-colors"
          >
            {authBusy ? 'Connecting…' : 'Sign in with Google'}
          </button>
        )}

        {mode === 'modal' && onOpenFullPage && (
          <button
            type="button"
            onClick={onOpenFullPage}
            className="h-8 px-3 text-xs font-medium text-[#475569] dark:text-slate-300 hover:text-[#0A2240] dark:hover:text-white underline underline-offset-4 transition-colors"
          >
            Open full tab
          </button>
        )}
      </div>
    </div>
  );

  const proseSections = (
    <div className="space-y-8 text-sm sm:text-[15px] text-[#334155] dark:text-slate-300 leading-relaxed max-w-[70ch]">
      {/* Intro */}
      <section className="space-y-3 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div className="text-xs text-[#475569] dark:text-slate-400">
          <span>Last updated {PRIVACY_LAST_UPDATED}</span>
          <span className="mx-2" aria-hidden="true">
            ·
          </span>
          <span>Independent student project</span>
        </div>
        <p>
          AdDUssistant is an academic planning, QPI tracking, and campus companion built and maintained by{' '}
          <strong className="font-semibold text-[#0A2240] dark:text-slate-100">
            Marco Senarillos
          </strong>
          , a Computer Science student at Ateneo de Davao University (AdDU). It is an independent student project and is not an official Ateneo de Davao University service.
        </p>
        <p>
          This page explains what information AdDUssistant stores, where it is kept, how it is used, and how you can erase it at any time.
        </p>
      </section>

      {/* Using without an account */}
      <section
        data-privacy-section="without-account"
        className="space-y-3 scroll-mt-20 border-b border-[#E2E8F0] dark:border-slate-800 pb-6"
      >
        <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
          Using AdDUssistant without an account
        </h2>
        <p>You can use every tool in AdDUssistant without signing in.</p>
        <p>
          When you do not sign in, your selected degree roadmap, entered letter grades, weekly class schedule, tardiness tracker counts, backlogs, custom prerequisite overrides, and light or dark theme preference are stored only in your browser&apos;s local storage on your device. This information is not sent to any database, and no remote copy is kept anywhere else.
        </p>
        <p>
          Clearing your browser&apos;s site data—or using the erase button below—removes this information from your device.
        </p>
      </section>

      {/* What is stored when you sign in */}
      <section
        data-privacy-section="when-signed-in"
        className="space-y-5 scroll-mt-20 border-b border-[#E2E8F0] dark:border-slate-800 pb-6"
      >
        <div className="space-y-2">
          <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            What is stored when you sign in
          </h2>
          <p>
            Signing in with Google is completely optional. It allows your AdDUssistant roadmap, grades, and term tools to synchronize automatically across your devices. When signed in, AdDUssistant stores the following information:
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[#0A2240] dark:text-slate-100">
            Google account information
          </h3>
          <ul className="list-disc pl-5 space-y-1 text-sm text-[#475569] dark:text-slate-300">
            <li>Your name</li>
            <li>Your email address</li>
            <li>A link to your Google profile picture and your Firebase user ID</li>
          </ul>
          <p className="text-sm text-[#475569] dark:text-slate-400">
            AdDUssistant never receives or stores your Google password.
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[#0A2240] dark:text-slate-100">
            Academic roadmap &amp; QPI data
          </h3>
          <ul className="list-disc pl-5 space-y-1 text-sm text-[#475569] dark:text-slate-300">
            <li>Your selected AdDU curriculum or custom academic plan</li>
            <li>Semesters and courses you have added, edited, or removed</li>
            <li>Entered letter grades and QPI unit inclusion toggles</li>
          </ul>
        </div>

        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-[#0A2240] dark:text-slate-100">
            Term &amp; campus tool data
          </h3>
          <ul className="list-disc pl-5 space-y-1 text-sm text-[#475569] dark:text-slate-300">
            <li>Weekly class schedule blocks, sections, and room codes</li>
            <li>Tardiness tracker courses, absence counts, late counts, and notes</li>
            <li>Backlogs (class and miscellaneous to-do items, priorities, due dates, and completion status)</li>
            <li>Custom prerequisite flowchart overrides</li>
          </ul>
          <p className="text-sm text-[#475569] dark:text-slate-400">
            Your light or dark appearance preference stays saved locally in your browser.
          </p>
        </div>
      </section>

      {/* Feedback */}
      <section
        data-privacy-section="feedback-contact"
        className="space-y-3 scroll-mt-20 border-b border-[#E2E8F0] dark:border-slate-800 pb-6"
      >
        <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
          Feedback
        </h2>
        <p>
          If you submit feedback through the linked Google Form or email Marco directly, only the message and details you choose to include in that form response or email are sent so he can investigate bugs or reply to you. AdDUssistant does not silently attach your grades, schedule, or local planner state to feedback submissions.
        </p>
      </section>

      {/* What the app does not do */}
      <section
        data-privacy-section="what-it-does-not-do"
        className="space-y-3 scroll-mt-20 border-b border-[#E2E8F0] dark:border-slate-800 pb-6"
      >
        <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
          What AdDUssistant does not do
        </h2>
        <p>AdDUssistant does not:</p>
        <ul className="list-disc pl-5 space-y-1 text-sm text-[#475569] dark:text-slate-300">
          <li>Connect your account to AdDU SIS or official university student portals</li>
          <li>View or modify your actual class enlistment or registration</li>
          <li>Collect student ID numbers or official transcript records from AdDU</li>
          <li>Use an internal admin dashboard to browse individual students&apos; grades, schedules, or tasks</li>
          <li>Use Google Analytics, third-party ad trackers, or advertising pixels</li>
          <li>Sell, rent, or share your personal information</li>
          <li>Track your activity on other websites</li>
        </ul>
        <p className="text-sm text-[#475569] dark:text-slate-400">
          Curriculum and prerequisite lists can be refreshed from the public AdDU curriculum directory (
          <a
            href="https://account-uan.addu.edu.ph/current-curriculum"
            target="_blank"
            rel="noreferrer"
            className="underline hover:text-[#0A2240] dark:hover:text-slate-200"
          >
            account-uan.addu.edu.ph
          </a>
          ). Those catalogs contain public course metadata only and are never linked to your account.
        </p>
      </section>

      {/* Who can access your data */}
      <section
        data-privacy-section="who-can-access"
        className="space-y-3 scroll-mt-20 border-b border-[#E2E8F0] dark:border-slate-800 pb-6"
      >
        <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
          Who can access your data
        </h2>
        <p>
          Your synced workspace is locked to your authenticated account (<code className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700">ownerId</code>) using strict Cloud Firestore security rules and cannot be read or modified by any other AdDUssistant user.
        </p>
        <p>
          Marco maintains the Firebase project solely to keep the service running and does not look through individual users&apos; grades, schedules, or backlogs. User data is never shared with Ateneo de Davao University or external third parties. Information may only be disclosed if strictly required by a valid legal obligation or lawful request.
        </p>
      </section>

      {/* Where your data is stored */}
      <section
        data-privacy-section="where-stored"
        className="space-y-3 scroll-mt-20 border-b border-[#E2E8F0] dark:border-slate-800 pb-6"
      >
        <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
          Where your data is stored
        </h2>
        <p>When you sign in or load the site, AdDUssistant relies on the following infrastructure:</p>
        <ul className="list-disc pl-5 space-y-2 text-sm text-[#475569] dark:text-slate-300">
          <li>
            <strong className="font-semibold text-[#0A2240] dark:text-slate-100">
              Cloud Firestore (Google Firebase)
            </strong>{' '}
            stores your synced roadmap, grades, weekly schedule, tardiness tracker, backlogs, and prerequisite overrides when signed in.
          </li>
          <li>
            <strong className="font-semibold text-[#0A2240] dark:text-slate-100">
              Firebase Authentication &amp; Google
            </strong>{' '}
            handle Google sign-in securely. Your Google password is never seen by AdDUssistant.
          </li>
          <li>
            <strong className="font-semibold text-[#0A2240] dark:text-slate-100">
              Web Hosting (Google Cloud Run / AI Studio)
            </strong>{' '}
            serves the website and may process standard short-lived network request metadata (such as IP address and browser user agent) needed to deliver pages securely.
          </li>
        </ul>
      </section>

      {/* Cookies & local storage */}
      <section
        data-privacy-section="storage-cookies"
        className="space-y-3 scroll-mt-20 border-b border-[#E2E8F0] dark:border-slate-800 pb-6"
      >
        <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
          Cookies &amp; browser storage
        </h2>
        <p>
          AdDUssistant does not run Google Analytics or advertising cookies. Your browser&apos;s local storage and IndexedDB are used solely to keep your offline planner data on your device, remember your light or dark theme choice, and keep your Firebase Google session active when you choose to sign in.
        </p>
      </section>

      {/* Deleting your data */}
      <section
        data-privacy-section="deleting-data"
        className="space-y-4 scroll-mt-20 border-b border-[#E2E8F0] dark:border-slate-800 pb-6"
      >
        <div className="space-y-2">
          <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            Deleting your data
          </h2>
          <p>You can delete your local or cloud data at any time:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#475569] dark:text-slate-300">
            <li>
              <strong className="font-semibold text-[#0A2240] dark:text-slate-100">Sign out</strong>{' '}
              keeps your synced Google Cloud copy safe while letting you continue locally on this browser.
            </li>
            <li>
              <strong className="font-semibold text-[#0A2240] dark:text-slate-100">
                Erase all information on this device
              </strong>{' '}
              wipes locally stored grades, custom plans, schedules, tardiness counts, backlogs, and overrides from this browser (and signs you out so your cloud copy is untouched).
            </li>
            <li>
              <strong className="font-semibold text-[#0A2240] dark:text-slate-100">
                Delete account &amp; cloud data
              </strong>{' '}
              immediately removes your Firestore roadmap and suite documents, deletes your AdDUssistant Firebase Auth sign-in record, and wipes your local browser copy. Account deletion takes effect immediately and cannot be undone.
            </li>
          </ul>
        </div>

        {/* Working Deletion Actions */}
        <div className="p-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-slate-900/90 space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenEraseDeviceModal}
              className="h-9 px-3.5 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:border-[#DC2626]/50 hover:text-[#DC2626] dark:hover:text-rose-400 transition-colors inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Erase all information on this device</span>
            </button>

            {user && !confirmingDeleteAccount && (
              <button
                type="button"
                onClick={() => {
                  setDeleteError(null);
                  setConfirmingDeleteAccount(true);
                }}
                className="h-9 px-3.5 text-xs font-semibold text-white bg-[#DC2626] hover:bg-red-700 rounded-lg transition-colors inline-flex items-center gap-1.5"
              >
                <UserX className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Delete account &amp; cloud data</span>
              </button>
            )}
          </div>

          {!user && (
            <p className="text-xs text-[#475569] dark:text-slate-400">
              Sign in with Google above if you want to permanently delete a previously synced cloud account and its Firestore records.
            </p>
          )}

          {user && confirmingDeleteAccount && (
            <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2.5">
              <p className="text-xs font-semibold text-[#DC2626] dark:text-rose-400">
                Permanently delete your AdDUssistant account ({user.email || user.displayName}) and all synced cloud and local data?
              </p>
              <p className="text-xs text-[#475569] dark:text-slate-400 leading-relaxed">
                This deletes your Firestore roadmap and term tools, removes your Firebase sign-in record, and wipes this browser&apos;s local copy immediately. It cannot be undone.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => void handleConfirmDeleteAccount()}
                  className="h-9 px-4 text-xs font-semibold text-white bg-[#DC2626] hover:bg-red-700 disabled:opacity-60 rounded-lg transition-colors"
                >
                  {deletingAccount ? 'Deleting account…' : 'Yes, permanently delete everything'}
                </button>
                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => {
                    setConfirmingDeleteAccount(false);
                    setDeleteError(null);
                  }}
                  className="h-9 px-3.5 text-xs font-medium text-[#475569] dark:text-slate-300 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:text-[#0A2240] dark:hover:text-white transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {deleteError && (
            <p role="alert" className="text-xs text-[#DC2626] dark:text-rose-400">
              {deleteError}
            </p>
          )}
        </div>
      </section>

      {/* Security & Terms */}
      <section
        data-privacy-section="security-terms"
        className="space-y-4 scroll-mt-20 border-b border-[#E2E8F0] dark:border-slate-800 pb-6"
      >
        <div className="space-y-2">
          <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            Security &amp; Terms of Use
          </h2>
          <p>
            AdDUssistant uses Firebase Authentication, owner-scoped Cloud Firestore security rules, and HTTPS encryption in transit between your browser and Google&apos;s servers. While no online service can guarantee absolute security, reasonable steps will be taken to investigate and address any security issue affecting user data.
          </p>
          <p>
            AdDUssistant is provided free of charge as a student planning aid, &ldquo;as is&rdquo; without official registrar or academic warranty. Please verify official grades, honors eligibility, prerequisite chains, and absence limits against official Ateneo de Davao University records and your course syllabi.
          </p>
          <p className="text-sm text-[#475569] dark:text-slate-400">
            If these practices or terms change, this page will be updated and the date at the top will change. Previously collected data will not be used for a materially different purpose without notice.
          </p>
        </div>
      </section>

      {/* Questions */}
      <section data-privacy-section="questions" className="space-y-3 scroll-mt-20">
        <h2 className="text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
          Questions
        </h2>
        <p>
          Questions about your data, account deletion, or this Privacy &amp; Terms page can be sent directly through either channel—both reach Marco directly:
        </p>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <a
            href={FEEDBACK_FORM_URL}
            target="_blank"
            rel="noreferrer"
            className="h-10 px-4 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <MessageSquare className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Feedback Form</span>
            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>

          <a
            href={`mailto:${CONTACT_EMAIL}?subject=AdDUssistant%20Privacy%20%26%20Terms`}
            className="h-10 px-4 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{CONTACT_EMAIL}</span>
          </a>
        </div>
      </section>
    </div>
  );

  if (mode === 'modal') {
    return (
      <div ref={containerRef} className="space-y-6">
        {statusCard}

        {/* Compact Section Jump Links */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pb-4 border-b border-[#E2E8F0] dark:border-slate-800 text-xs">
          {SECTION_LINKS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => scrollToSection(sec.id)}
              className="text-[#475569] dark:text-slate-400 hover:text-[#003380] dark:hover:text-blue-400 hover:underline underline-offset-4 transition-colors"
            >
              {sec.label}
            </button>
          ))}
        </div>

        {proseSections}
      </div>
    );
  }

  return (
    <div ref={containerRef} className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
      <div className="xl:col-span-8">{proseSections}</div>

      <aside className="xl:col-span-4 space-y-5 xl:sticky xl:top-24">
        {statusCard}

        <nav
          aria-label="Privacy & Terms sections"
          className="p-4 rounded-xl border border-[#E2E8F0] dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5"
        >
          <div className="text-xs font-semibold text-[#0A2240] dark:text-slate-100">
            On this page
          </div>
          <ul className="space-y-1">
            {SECTION_LINKS.map((sec) => (
              <li key={sec.id}>
                <button
                  type="button"
                  onClick={() => scrollToSection(sec.id)}
                  className="w-full text-left py-1 text-xs text-[#475569] dark:text-slate-400 hover:text-[#003380] dark:hover:text-blue-400 transition-colors"
                >
                  {sec.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
      </aside>
    </div>
  );
}
