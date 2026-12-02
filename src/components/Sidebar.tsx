import {
  Award,
  BookOpen,
  Building2,
  CalendarClock,
  CheckSquare,
  GitFork,
  GraduationCap,
  LayoutList,
  ShieldAlert,
  ShieldCheck,
  User as UserIcon,
  X,
} from 'lucide-react';
import type { WorkspaceView } from '../types/qpi';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onOpenAbout: () => void;
  activeProgramCode: string;
  cumulativeQpiLabel: string;
}

interface NavItem {
  id: WorkspaceView;
  label: string;
  description: string;
  icon: typeof LayoutList;
}

const ROADMAP_NAV_ITEMS: NavItem[] = [
  {
    id: 'planner',
    label: 'Planner',
    description: 'Courses & QPI ledger',
    icon: LayoutList,
  },
  {
    id: 'honors',
    label: 'Honors',
    description: 'Dean’s List & targets',
    icon: Award,
  },
  {
    id: 'flowchart',
    label: 'Flowchart',
    description: 'AdDU prerequisites & chains',
    icon: GitFork,
  },
  {
    id: 'curricula',
    label: 'Curricula',
    description: 'AdDU degree directory',
    icon: GraduationCap,
  },
  {
    id: 'guide',
    label: 'Guide',
    description: '4.0 scale & rules',
    icon: BookOpen,
  },
];

const SUITE_NAV_ITEMS: NavItem[] = [
  {
    id: 'schedule',
    label: 'Schedule',
    description: 'Weekly grid & conflicts',
    icon: CalendarClock,
  },
  {
    id: 'attendance',
    label: 'Tardiness Tracker',
    description: 'Absences, lates & FD guard',
    icon: ShieldAlert,
  },
  {
    id: 'deliverables',
    label: 'Backlogs',
    description: 'Class & misc to-do list',
    icon: CheckSquare,
  },
  {
    id: 'campus',
    label: 'Campus & Portals',
    description: 'Room decoder & AdDU links',
    icon: Building2,
  },
];

const INFO_NAV_ITEMS: NavItem[] = [
  {
    id: 'privacy',
    label: 'Privacy & Terms',
    description: 'Data, cloud sync & terms',
    icon: ShieldCheck,
  },
];

export function Sidebar({
  activeView,
  onSelectView,
  mobileOpen,
  onCloseMobile,
  onOpenAbout,
  activeProgramCode,
  cumulativeQpiLabel,
}: SidebarProps) {
  const handleNavClick = (view: WorkspaceView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeView === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleNavClick(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`w-full px-3.5 py-2 rounded-xl text-left flex items-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400 ${
          isActive
            ? 'bg-[#0A2240] dark:bg-blue-600 text-white shadow-xs'
            : 'text-[#475569] dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-[#0A2240] dark:hover:text-slate-100'
        }`}
      >
        <Icon
          className={`w-4 h-4 shrink-0 ${
            isActive ? 'text-white' : 'text-[#475569] dark:text-slate-400'
          }`}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <div
            className={`text-sm font-medium leading-tight whitespace-nowrap ${
              isActive ? 'text-white' : 'text-[#0A2240] dark:text-slate-100'
            }`}
          >
            {item.label}
          </div>
          <div
            className={`text-[11px] leading-tight mt-0.5 truncate ${
              isActive ? 'text-white/80' : 'text-[#475569] dark:text-slate-400'
            }`}
          >
            {item.description}
          </div>
        </div>
      </button>
    );
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F8FAFC] dark:bg-slate-900 border-r border-[#E2E8F0] dark:border-slate-800">
      {/* Brand Header */}
      <div className="h-16 px-5 border-b border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 bg-white dark:bg-[#0B1221]">
        <button
          type="button"
          onClick={() => handleNavClick('planner')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400 rounded-md"
        >
          <BrandLogo className="w-7 h-7 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            AdDUssistant
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100 rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav aria-label="Workspace navigation" className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
        <div>
          <p className="px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-500">
            Academic Roadmap
          </p>
          <div className="space-y-1">{ROADMAP_NAV_ITEMS.map(renderNavButton)}</div>
        </div>

        <div>
          <p className="px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-500">
            Term &amp; Campus Tools
          </p>
          <div className="space-y-1">{SUITE_NAV_ITEMS.map(renderNavButton)}</div>
        </div>

        <div>
          <p className="px-3.5 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#475569] dark:text-slate-500">
            Policy &amp; Info
          </p>
          <div className="space-y-1">
            {INFO_NAV_ITEMS.map(renderNavButton)}
            <button
              type="button"
              onClick={() => {
                onOpenAbout();
                onCloseMobile();
              }}
              className="w-full px-3.5 py-2 rounded-xl text-left flex items-center gap-3 transition-colors text-[#475569] dark:text-slate-400 hover:bg-white dark:hover:bg-slate-800 hover:text-[#0A2240] dark:hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400"
            >
              <UserIcon
                className="w-4 h-4 shrink-0 text-[#475569] dark:text-slate-400"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-sm font-medium leading-tight whitespace-nowrap text-[#0A2240] dark:text-slate-100">
                  About Marco
                </div>
                <div className="text-[11px] leading-tight mt-0.5 truncate text-[#475569] dark:text-slate-400">
                  Who made this
                </div>
              </div>
            </button>
          </div>
        </div>
      </nav>

      {/* Quiet Bottom Active Context */}
      <div className="p-4 border-t border-[#E2E8F0] dark:border-slate-800 bg-white/70 dark:bg-[#0B1221]/80 space-y-1.5 shrink-0">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#475569] dark:text-slate-400">Active Course</span>
          <span className="font-mono font-semibold text-[#0A2240] dark:text-slate-100 truncate max-w-[115px]">
            {activeProgramCode}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#475569] dark:text-slate-400">Cumulative QPI</span>
          <span className="font-mono font-semibold text-[#0A2240] dark:text-slate-100 tabular-nums">
            {cumulativeQpiLabel}
          </span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0A2240]/35 dark:bg-black/65 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10 shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
