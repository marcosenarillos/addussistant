import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown, RefreshCw, Search } from 'lucide-react';
import { CLUSTER_DISPLAY_ORDER, getCategoryLabel, getClusterName } from '../data/clusters';
import type { ProgramTemplate } from '../types/qpi';

interface ProgramDropdownProps {
  catalog: ProgramTemplate[];
  selectedProgramCode: string;
  selectedProgramName: string;
  onSelectProgram: (program: ProgramTemplate) => void;
  onSelectCustom: () => void;
  onRefreshLive: () => void;
  refreshingCatalog: boolean;
  disabled?: boolean;
}

export function ProgramDropdown({
  catalog,
  selectedProgramCode,
  selectedProgramName,
  onSelectProgram,
  onSelectCustom,
  onRefreshLive,
  refreshingCatalog,
  disabled = false,
}: ProgramDropdownProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setTimeout(() => searchInputRef.current?.focus(), 30);
    }
  }, [open]);

  const groupedPrograms = useMemo(() => {
    const query = search.trim().toLowerCase();
    const filtered = catalog.filter((program) => {
      if (categoryFilter !== 'ALL') {
        if (categoryFilter === 'GRADUATE') {
          if (program.category !== 'GRADUATE' && program.category !== 'POST-GRADUATE') {
            return false;
          }
        } else if (program.category !== categoryFilter) {
          return false;
        }
      }

      if (!query) return true;
      const clusterName = getClusterName(program.divisionCode).toLowerCase();
      return (
        program.code.toLowerCase().includes(query) ||
        program.description.toLowerCase().includes(query) ||
        clusterName.includes(query)
      );
    });

    const groups = new Map<string, ProgramTemplate[]>();
    for (const p of filtered) {
      const div = p.divisionCode || 'OTHER';
      if (!groups.has(div)) groups.set(div, []);
      groups.get(div)!.push(p);
    }

    const sortedKeys = Array.from(groups.keys()).sort((a, b) => {
      const ia = CLUSTER_DISPLAY_ORDER.indexOf(a);
      const ib = CLUSTER_DISPLAY_ORDER.indexOf(b);
      if (ia === -1 && ib === -1) return a.localeCompare(b);
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });

    return sortedKeys.map((key) => ({
      divisionCode: key,
      clusterName: getClusterName(key),
      programs: groups.get(key)!.sort((a, b) => a.code.localeCompare(b.code)),
    }));
  }, [catalog, search, categoryFilter]);

  const totalMatchCount = useMemo(
    () => groupedPrograms.reduce((acc, g) => acc + g.programs.length, 0),
    [groupedPrograms],
  );

  return (
    <div className="relative w-full" ref={containerRef}>
      <div className="flex flex-col sm:flex-row sm:items-stretch gap-2.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className="flex-1 flex items-center justify-between gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl text-left hover:border-[#0A2240]/40 dark:hover:border-slate-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400 disabled:opacity-60 transition-colors"
        >
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[#475569] dark:text-slate-400">
              AdDU Degree Program
            </div>
            <div className="text-sm sm:text-base font-semibold text-[#0A2240] dark:text-slate-100 truncate">
              {selectedProgramCode === 'CUSTOM'
                ? 'Custom Academic Plan'
                : `${selectedProgramCode} — ${selectedProgramName}`}
            </div>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-[#475569] dark:text-slate-400 shrink-0 transition-transform duration-150 ${
              open ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={onRefreshLive}
          disabled={refreshingCatalog || disabled}
          title="Refresh latest curriculum catalog from account-uan.addu.edu.ph"
          className="px-4 py-3 text-xs font-medium text-[#475569] dark:text-slate-300 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-xl hover:text-[#0A2240] dark:hover:text-slate-100 hover:border-[#0A2240]/30 dark:hover:border-slate-600 disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshingCatalog ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{refreshingCatalog ? 'Refreshing…' : 'Sync Catalog'}</span>
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          aria-label="AdDU Degree Programs"
          className="absolute left-0 right-0 mt-2 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-xl shadow-xl z-30 overflow-hidden"
        >
          <div className="p-3 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#0B1221] space-y-2.5">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#475569] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search AdDU program code, degree title, or cluster…"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 placeholder:text-[#475569]/70 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg">
                {[
                  { id: 'ALL', label: 'All' },
                  { id: 'COLLEGIATE', label: 'Undergraduate' },
                  { id: 'GRADUATE', label: 'Graduate' },
                  { id: 'LAW', label: 'Law' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setCategoryFilter(tab.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      categoryFilter === tab.id
                        ? 'bg-[#0A2240] dark:bg-blue-600 text-white'
                        : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
              <span className="text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                {totalMatchCount} programs
              </span>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-[#E2E8F0]/60 dark:divide-slate-800">
            <button
              type="button"
              onClick={() => {
                onSelectCustom();
                setOpen(false);
              }}
              className="w-full px-4 py-2.5 text-left hover:bg-[#F8FAFC] dark:hover:bg-slate-800/70 flex items-center justify-between gap-3 transition-colors"
            >
              <div>
                <div className="text-sm font-medium text-[#0A2240] dark:text-slate-100">
                  Custom Blank Curriculum
                </div>
                <div className="text-xs text-[#475569] dark:text-slate-400">
                  Build your own semester-by-semester course list from scratch
                </div>
              </div>
              {selectedProgramCode === 'CUSTOM' && (
                <Check className="w-4 h-4 text-[#003380] dark:text-blue-400 shrink-0" aria-hidden="true" />
              )}
            </button>

            {groupedPrograms.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-[#475569] dark:text-slate-400">
                No AdDU programs match &ldquo;{search}&rdquo;.
              </div>
            ) : (
              groupedPrograms.map((group) => (
                <div key={group.divisionCode}>
                  <div className="px-4 py-1.5 bg-[#F8FAFC] dark:bg-[#0B1221] text-[11px] font-semibold text-[#475569] dark:text-slate-400 border-y border-[#E2E8F0]/70 dark:border-slate-800">
                    {group.clusterName}
                  </div>
                  <div>
                    {group.programs.map((program) => {
                      const isSelected = program.code === selectedProgramCode;
                      return (
                        <button
                          key={`${program.divisionCode}-${program.code}`}
                          type="button"
                          onClick={() => {
                            onSelectProgram(program);
                            setOpen(false);
                          }}
                          className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-3 transition-colors ${
                            isSelected
                              ? 'bg-[#F8FAFC] dark:bg-slate-800'
                              : 'hover:bg-[#F8FAFC] dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#0A2240] dark:text-slate-100 truncate">
                              <span className="font-mono font-semibold">{program.code}</span>
                              <span className="mx-1.5 text-[#475569] dark:text-slate-500" aria-hidden="true">
                                ·
                              </span>
                              <span>{program.description}</span>
                            </div>
                            <div className="text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                              {getCategoryLabel(program.category)} · {program.subjects.length}{' '}
                              courses
                            </div>
                          </div>
                          {isSelected && (
                            <Check
                              className="w-4 h-4 text-[#003380] dark:text-blue-400 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
