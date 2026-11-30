import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ChevronDown, Cloud, LogOut, Menu, Moon, RefreshCw, Sun } from 'lucide-react';
import type { ThemeMode } from '../hooks/useTheme';
import type { CloudSyncStatus, WorkspaceView } from '../types/qpi';
import { BrandLogo } from './BrandLogo';

interface TopBarProps {
  activeView: WorkspaceView;
  onOpenMobileSidebar: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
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
  theme,
  onToggleTheme,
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

      {/* Right: Theme Toggle + Primary Google Sync Action */}
      <div className="flex items-center gap-2.5 shrink-0" ref={menuRef}>
        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-pressed={theme === 'dark'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="h-9 px-3 text-xs sm:text-sm font-medium text-[#0A2240] dark:text-slate-200 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">Dark</span>
            </>
          )}
        </button>

        {!user ? (
          <button
            type="button"
            onClick={onSignIn}
            disabled={authBusy}
            className="h-9 px-4 text-xs sm:text-sm font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400"
          >
            {authBusy ? 'Connecting…' : 'Sync with Google'}
          </button>
        ) : (
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="h-9 flex items-center gap-2 px-3 text-sm font-medium text-[#0A2240] dark:text-slate-100 border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400"
            >
              <Cloud className="w-4 h-4 text-[#003380] dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span className="max-w-[130px] truncate">
                {user.displayName || user.email || 'Google Account'}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-lg py-2 z-40">
                <div className="px-4 py-2 border-b border-[#E2E8F0] dark:border-slate-800">
                  <p className="text-xs font-medium text-[#0A2240] dark:text-slate-100 truncate">
                    {user.displayName || 'Signed in'}
                  </p>
                  <p className="text-xs text-[#475569] dark:text-slate-400 truncate">{user.email}</p>
                  <p className="text-[11px] text-[#475569] dark:text-slate-400 mt-1">
                    Status: {syncLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onForceSync();
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#0A2240] dark:text-slate-100 hover:bg-[#F8FAFC] dark:hover:bg-slate-800 flex items-center gap-2.5 transition-colors"
                >
                  <RefreshCw className="w-4 h-4 text-[#475569] dark:text-slate-400" aria-hidden="true" />
                  <span>Sync Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onSignOut();
                  }}
                  className="w-full px-4 py-2 text-left text-sm text-[#DC2626] dark:text-rose-400 hover:bg-red-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 transition-colors"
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
