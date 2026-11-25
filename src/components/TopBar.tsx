import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ChevronDown, Cloud, LogOut, Menu, RefreshCw } from 'lucide-react';
import type { CloudSyncStatus, WorkspaceView } from '../types/qpi';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  activeView: WorkspaceView;
  onOpenMobileSidebar: () => void;
  user: User | null;
  syncStatus: CloudSyncStatus;
  onSignIn: () => void;
  onSignOut: () => void;
  onForceSync: () => void;
  authBusy: boolean;
}

const VIEW_TITLES: Record<WorkspaceView, string> = {
  planner: 'Course Roadmap & QPI Planner',
  honors: 'Honors & Target QPI',
  curricula: 'Official AdDU Curricula',
  guide: 'AdDU 4.0 QPI Guide',
};

export function TopBar({
  activeView,
  onOpenMobileSidebar,
  user,
  syncStatus,
  onSignIn,
  onSignOut,
  onForceSync,
  authBusy,
}: TopBarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const syncLabel =
    syncStatus === 'syncing'
      ? 'Syncing…'
      : syncStatus === 'synced'
        ? 'Cloud Synced'
        : syncStatus === 'error'
          ? 'Sync Error'
          : 'Local Only';

  return (
    <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0] px-4 sm:px-8 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Mobile Sidebar Toggle + Contextual Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-2 text-[#0A2240] hover:bg-[#F8FAFC] rounded-lg transition-colors shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <BrandLogo className="w-6 h-6 shrink-0" />
          <span className="font-display text-base font-bold tracking-tight text-[#0A2240] whitespace-nowrap">
            AdDUssistant
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-2 text-sm min-w-0">
          <span className="text-[#475569] whitespace-nowrap">AdDUssistant</span>
          <span className="text-[#475569]/60" aria-hidden="true">
            /
          </span>
          <span className="font-medium text-[#0A2240] truncate">
            {VIEW_TITLES[activeView]}
          </span>
        </div>
      </div>

      {/* Right: Primary Google Sync Action */}
      <div className="flex items-center shrink-0" ref={menuRef}>
        {!user ? (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#0A2240] rounded-lg hover:bg-[#003380] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380]"
          >
            {authBusy ? 'Connecting…' : 'Sync with Google'}
          </button>
        ) : (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-[#0A2240] border border-[#E2E8F0] bg-[#F8FAFC] rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380]"
            >
              <Cloud className="w-4 h-4 text-[#003380] shrink-0" aria-hidden="true" />
              <span className="max-w-[130px] truncate">
                {user.displayName || user.email || 'Google Account'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#475569] shrink-0" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white border border-[#E2E8F0] rounded-xl shadow-lg py-2 z-40">
                <div className="px-4 py-2 border-b border-[#E2E8F0]">
                  <p className="text-xs font-medium text-[#0A2240] truncate">
                    {user.displayName || 'Signed in'}
                  </p>
                  <p className="text-xs text-[#475569] truncate">{user.email}</p>
                  <p className="text-[11px] text-[#475569] mt-1">Status: {syncLabel}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onForceSync();
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#0A2240] hover:bg-[#F8FAFC] flex items-center gap-2.5 transition-colors"
                >
                  <RefreshCw className="w-4 h-4 text-[#475569]" aria-hidden="true" />
                  <span>Sync Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#DC2626] hover:bg-red-50 flex items-center gap-2.5 transition-colors"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </header>
  );
}
