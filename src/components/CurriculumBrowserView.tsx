import { useMemo, useState } from 'react';
import { ArrowRight, RefreshCw, Search } from 'lucide-react';
import { getCategoryLabel, getClusterName } from '../data/clusters';
import { getTermLabel, getYearLabel } from '../lib/qpiEngine';
import type { ProgramTemplate } from '../types/qpi';

interface CurriculumBrowserViewProps {
  catalog: ProgramTemplate[];
  activeProgramCode: string;
  onLoadProgram: (program: ProgramTemplate) => void;
  onRefreshLive: () => void;
  refreshingCatalog: boolean;
}

export function CurriculumBrowserView({
  catalog,
  activeProgramCode,
  onLoadProgram,
  onRefreshLive,
  refreshingCatalog,
}: CurriculumBrowserViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('ALL');
  const [inspectedCode, setInspectedCode] = useState<string>(
    activeProgramCode !== 'CUSTOM' ? activeProgramCode : catalog[0]?.code || '',
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalog.filter((p) => {
      if (category !== 'ALL') {
        if (category === 'GRADUATE') {
          if (p.category !== 'GRADUATE' && p.category !== 'POST-GRADUATE') return false;
        } else if (p.category !== category) {
          return false;
        }
      }
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        getClusterName(p.divisionCode).toLowerCase().includes(q)
      );
    });
  }, [catalog, search, category]);

  const inspectedProgram = useMemo(
    () => catalog.find((p) => p.code === inspectedCode) ?? filtered[0] ?? null,
    [catalog, inspectedCode, filtered],
  );

  const groupedSubjects = useMemo(() => {
    if (!inspectedProgram) return [];
    const map = new Map<string, { year: number; sem: number; label: string; subjects: typeof inspectedProgram.subjects }>();
    for (const s of inspectedProgram.subjects) {
      const y = Number.parseInt(s.yearLevel, 10) || 1;
      const t = Number.parseInt(s.semester, 10) || 1;
      const termCode = t === 2 ? '2' : t === 3 ? '3' : '1';
      const key = `${y}-${t}`;
      if (!map.has(key)) {
        map.set(key, {
          year: y,
          sem: t,
          label: `${getYearLabel(y)} · ${getTermLabel(termCode)}`,
          subjects: [],
        });
      }
      map.get(key)!.subjects.push(s);
    }
    return Array.from(map.values()).sort((a, b) =>
      a.year !== b.year ? a.year - b.year : a.sem - b.sem,
    );
  }, [inspectedProgram]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            AdDU Official Curriculum Directory
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
            Browse degree prospectuses sourced from AdDU&apos;s curriculum portal and load any program directly into your QPI Planner.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshLive}
          disabled={refreshingCatalog}
          className="px-4 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:border-[#0A2240]/40 dark:hover:border-slate-500 disabled:opacity-60 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 ${refreshingCatalog ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>{refreshingCatalog ? 'Syncing with AdDU…' : 'Sync Live from AdDU'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left List */}
        <div className="lg:col-span-5 lg:h-[640px] flex flex-col border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
          <div className="p-4 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#131D33] space-y-3 shrink-0">
            <div className="relative">
              <Search
                className="w-4 h-4 text-[#475569] dark:text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter programs or clusters…"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 placeholder:text-[#475569]/70 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-0.5 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg">
              {[
                { id: 'ALL', label: 'All' },
                { id: 'COLLEGIATE', label: 'Undergraduate' },
                { id: 'GRADUATE', label: 'Graduate' },
                { id: 'LAW', label: 'Law' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    category === tab.id
                      ? 'bg-[#0A2240] dark:bg-blue-600 text-white'
                      : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 max-h-[500px] lg:max-h-none overflow-y-auto divide-y divide-[#E2E8F0]/70 dark:divide-slate-800">
            {filtered.map((p) => {
              const selected = inspectedProgram?.code === p.code;
              return (
                <button
                  key={`${p.divisionCode}-${p.code}`}
                  type="button"
                  onClick={() => setInspectedCode(p.code)}
                  className={`w-full px-4 py-3 text-left transition-colors ${
                    selected
                      ? 'bg-[#F8FAFC] dark:bg-slate-800'
                      : 'hover:bg-[#F8FAFC]/70 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#0A2240] dark:text-slate-100">
                      {p.code}
                    </span>
                    <span className="text-[11px] text-[#475569] dark:text-slate-400 tabular-nums">
                      {p.subjects.length} subjects
                    </span>
                  </div>
                  <div className="mt-0.5 text-sm font-medium text-[#0A2240] dark:text-slate-200 line-clamp-1">
                    {p.description}
                  </div>
                  <div className="mt-0.5 text-xs text-[#475569] dark:text-slate-400">
                    {getClusterName(p.divisionCode)} · {getCategoryLabel(p.category)}
                  </div>
                </button>
              );
            })}
            {filtered.length === 0 && (
              <div className="px-4 py-10 text-center text-sm text-[#475569] dark:text-slate-400">
                No programs found.
              </div>
            )}
          </div>
        </div>

        {/* Right Detail Preview */}
        <div className="lg:col-span-7 lg:h-[640px] flex flex-col border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
          {inspectedProgram ? (
            <>
              <div className="p-6 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#131D33] flex flex-wrap items-start justify-between gap-4 shrink-0">
                <div className="space-y-1">
                  <div className="text-xs font-medium text-[#475569] dark:text-slate-400">
                    {getClusterName(inspectedProgram.divisionCode)} ·{' '}
                    {getCategoryLabel(inspectedProgram.category)}
                  </div>
                  <h2 className="text-lg font-bold text-[#0A2240] dark:text-slate-100">
                    {inspectedProgram.code} — {inspectedProgram.description}
                  </h2>
                  <p className="text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                    {inspectedProgram.subjects.length} subjects ·{' '}
                    {inspectedProgram.subjects
                      .reduce((sum, s) => sum + (s.units || 0), 0)
                      .toFixed(1)}{' '}
                    total units
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onLoadProgram(inspectedProgram)}
                  className="px-4 py-2.5 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0"
                >
                  <span>Load into Planner</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="p-6 space-y-6 flex-1 max-h-[540px] lg:max-h-none overflow-y-auto">
                {groupedSubjects.map((group) => (
                  <div key={group.label}>
                    <h3 className="text-xs font-semibold text-[#0A2240] dark:text-slate-200 mb-2">
                      {group.label}
                    </h3>
                    <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-lg divide-y divide-[#E2E8F0]/70 dark:divide-slate-800">
                      {group.subjects.map((subj, idx) => (
                        <div
                          key={`${subj.subjNo}-${idx}`}
                          className="px-3.5 py-2 flex items-center justify-between gap-4 text-xs"
                        >
                          <div className="min-w-0 flex items-center gap-3">
                            <span className="font-mono font-semibold text-[#0A2240] dark:text-slate-100 w-24 shrink-0">
                              {subj.subjNo}
                            </span>
                            <div className="min-w-0">
                              <div className="text-[#475569] dark:text-slate-300 truncate">
                                {subj.description}
                              </div>
                              {subj.prerequisites && subj.prerequisites.length > 0 && (
                                <div className="text-[11px] text-[#475569]/85 dark:text-slate-400 font-mono truncate mt-0.5">
                                  Prereq: {subj.prerequisites.join(', ')}
                                </div>
                              )}
                            </div>
                          </div>
                          <span className="font-mono text-[#0A2240] dark:text-slate-200 tabular-nums shrink-0">
                            {subj.units.toFixed(1)}u
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="p-12 text-center text-sm text-[#475569] dark:text-slate-400">
              Select a program on the left to inspect its semester breakdown.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
