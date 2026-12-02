import type { User } from 'firebase/auth';
import { Menu, Settings, User as UserIcon } from 'lucide-react';
import type { CloudSyncStatus, WorkspaceView } from '../types/qpi';
import { BrandLogo } from './BrandLogo';

export type UtilityModalType =
  | 'help'
  | 'account'
  | 'settings'
  | 'privacy'
  | 'about'
  | 'erase'
  | null;

interface TopBarProps {
  activeView: WorkspaceView;
  onOpenMobileSidebar: () => void;
  user: User | null;
  syncStatus: CloudSyncStatus;
  onOpenUtilityModal: (modal: Exclude<UtilityModalType, null>) => void;
}

const VIEW_TITLES: Record<WorkspaceView, string> = {
  planner: 'Course Roadmap & QPI Planner',
  honors: 'Honors & Target QPI',
  flowchart: 'Prerequisite & Course Flowchart',
  curricula: 'Official AdDU Curricula',
  guide: 'AdDU 4.0 QPI Guide',
  schedule: 'Class Schedule & Conflict Builder',
  attendance: 'Tardiness & Absence Tracker',
  deliverables: 'Backlogs & To-Do List',
  campus: 'Jacinto Campus Room Decoder & Portals',
  privacy: 'Privacy & Terms',
};

export function TopBar({
  activeView,
  onOpenMobileSidebar,
  user,
  syncStatus,
  onOpenUtilityModal,
}: TopBarProps) {
  const accountLabel = user
    ? `Account (${user.displayName || user.email || 'Signed in'}${
        syncStatus === 'syncing' ? ' · Syncing' : syncStatus === 'error' ? ' · Sync issue' : ''
      })`
    : 'Sign in or manage Google sync';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[#0B1221]/95 backdrop-blur-sm border-b border-[#E2E8F0] dark:border-slate-800 px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Mobile Sidebar Toggle + Contextual Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-[#0A2240] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 rounded-lg transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <BrandLogo className="w-6 h-6 shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-[#0A2240] dark:text-slate-100 whitespace-nowrap">
            AdDUssistant
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#475569] dark:text-slate-400 whitespace-nowrap">AdDUssistant</span>
          <span className="text-[#475569]/60 dark:text-slate-600" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-[#0A2240] dark:text-slate-100 truncate">
            {VIEW_TITLES[activeView]}
          </span>
        </div>
      </div>

      {/* Right: Help, Profile, and Settings Utility Controls */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          type="button"
          onClick={() => onOpenUtilityModal('help')}
          className="h-10 px-3 text-sm font-medium text-[#475569] dark:text-slate-300 hover:text-[#0A2240] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800/80 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400"
        >
          Help
        </button>

        <button
          type="button"
          onClick={() => onOpenUtilityModal('account')}
          aria-label={accountLabel}
          title={accountLabel}
          className={`relative w-10 h-10 rounded-full border flex items-center justify-center transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400 ${
            user
              ? 'border-[#003380] dark:border-blue-400 bg-[#F8FAFC] dark:bg-slate-800 text-[#0A2240] dark:text-blue-300 hover:bg-slate-100 dark:hover:bg-slate-700'
              : 'border-dashed border-[#94A3B8] dark:border-slate-600 text-[#475569] dark:text-slate-300 hover:border-[#0A2240] dark:hover:border-slate-400 hover:text-[#0A2240] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800/80'
          }`}
        >
          <UserIcon className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onOpenUtilityModal('settings')}
          aria-label="Settings"
          title="Settings"
          className="w-10 h-10 rounded-lg text-[#475569] dark:text-slate-300 hover:text-[#0A2240] dark:hover:text-white hover:bg-[#F8FAFC] dark:hover:bg-slate-800/80 flex items-center justify-center transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400"
        >
          <Settings className="w-[18px] h-[18px]" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
