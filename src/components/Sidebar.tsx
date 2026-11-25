import { Award, BookOpen, GraduationCap, LayoutList, X } from 'lucide-react';
import type { WorkspaceView } from '../types/qpi';
import { BrandLogo } from './BrandLogo';

interface SidebarProps {
  activeView: WorkspaceView;
  onSelectView: (view: WorkspaceView) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  activeProgramCode: string;
  cumulativeQpiLabel: string;
}

const NAV_ITEMS: {
  id: WorkspaceView;
  label: string;
  description: string;
  icon: typeof LayoutList;
}[] = [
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

export function Sidebar({
  activeView,
  onSelectView,
  mobileOpen,
  onCloseMobile,
  activeProgramCode,
  cumulativeQpiLabel,
}: SidebarProps) {
  const handleNavClick = (view: WorkspaceView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#F8FAFC] border-r border-[#E2E8F0]">
      {/* Brand Header */}
      <div className="h-16 px-5 border-b border-[#E2E8F0] flex items-center justify-between gap-3 shrink-0 bg-white">
        <button
          type="button"
          onClick={() => handleNavClick('planner')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#003380] rounded-md"
        >
          <BrandLogo className="w-7 h-7 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight text-[#0A2240]">
            AdDUssistant
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-[#475569] hover:text-[#0A2240] rounded-md"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation Buttons */}
      <nav aria-label="Workspace navigation" className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full px-3.5 py-2.5 rounded-xl text-left flex items-center gap-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] ${
                isActive
                  ? 'bg-[#0A2240] text-white shadow-xs'
                  : 'text-[#475569] hover:bg-white hover:text-[#0A2240]'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#475569]'}`}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div
                  className={`text-sm font-medium leading-tight whitespace-nowrap ${
                    isActive ? 'text-white' : 'text-[#0A2240]'
                  }`}
                >
                  {item.label}
                </div>
                <div
                  className={`text-[11px] leading-tight mt-0.5 truncate ${
                    isActive ? 'text-white/75' : 'text-[#475569]'
                  }`}
                >
                  {item.description}
                </div>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Quiet Bottom Active Context */}
      <div className="p-4 border-t border-[#E2E8F0] bg-white/70 space-y-1.5 shrink-0">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#475569]">Active Course</span>
          <span className="font-mono font-semibold text-[#0A2240] truncate max-w-[115px]">
            {activeProgramCode}
          </span>
        </div>
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#475569]">Cumulative QPI</span>
          <span className="font-mono font-semibold text-[#0A2240] tabular-nums">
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
            className="fixed inset-0 bg-[#0A2240]/35 backdrop-blur-[1px]"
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
