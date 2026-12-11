import { Menu } from 'lucide-react';
import type { WorkspaceView } from '../types/qpi';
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

export function TopBar({ activeView, onOpenMobileSidebar }: TopBarProps) {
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
    </header>
  );
}
