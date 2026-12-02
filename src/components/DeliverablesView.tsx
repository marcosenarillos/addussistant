import { useMemo, useRef, useState } from 'react';
import { FolderKanban, ListChecks, Plus, Sparkles, Trash2 } from 'lucide-react';
import { getTodayIso, isMiscCode, sortBacklogs } from '../lib/backlogHelpers';
import { findActiveSemester } from '../lib/qpiEngine';
import { createSampleDeliverablesFromRoadmap } from '../lib/suiteEngine';
import type { RoadmapState } from '../types/qpi';
import type { DeliverableItem, ScheduleItem } from '../types/suite';
import { BacklogForm } from './backlogs/BacklogForm';
import { BacklogItemRow } from './backlogs/BacklogItemRow';

interface DeliverablesViewProps {
  roadmap: RoadmapState;
  scheduleItems: ScheduleItem[];
  deliverables: DeliverableItem[];
  onAddDeliverable: (item: DeliverableItem) => void;
  onToggleDeliverable: (id: string) => void;
  onCyclePriority: (id: string) => void;
  onDeleteDeliverable: (id: string) => void;
  onClearCompleted: () => void;
  onBulkAddDeliverables: (items: DeliverableItem[], label: string) => void;
}

const SCOPE_TABS = [
  { id: 'all', label: 'All' },
  { id: 'classes', label: 'Classes' },
  { id: 'misc', label: 'Miscellaneous' },
] as const;

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'pending', label: 'Pending' },
  { id: 'completed', label: 'Done' },
] as const;

export function DeliverablesView({
  roadmap,
  scheduleItems,
  deliverables,
  onAddDeliverable,
  onToggleDeliverable,
  onCyclePriority,
  onDeleteDeliverable,
  onClearCompleted,
  onBulkAddDeliverables,
}: DeliverablesViewProps) {
  const [scopeFilter, setScopeFilter] = useState<'all' | 'classes' | 'misc'>('all');
  const [selectedClassFilter, setSelectedClassFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [viewMode, setViewMode] = useState<'grouped' | 'urgency'>('grouped');

  const [targetType, setTargetType] = useState<string>('MISC');
  const [customClassCode, setCustomClassCode] = useState<string>('');

  const titleInputRef = useRef<HTMLInputElement>(null);
  const todayIso = useMemo(() => getTodayIso(), []);

  // Collect class options from Schedule first, then active/all Roadmap courses
  const classOptions = useMemo(() => {
    const map = new Map<string, string>();
    const addOption = (rawCode: string, rawTitle: string) => {
      const code = rawCode.trim().toUpperCase();
      if (code && !isMiscCode(code) && !map.has(code)) {
        map.set(code, rawTitle.trim());
      }
    };

    for (const s of scheduleItems) addOption(s.courseCode, s.courseTitle);
    const activeSem = findActiveSemester(roadmap);
    if (activeSem) {
      for (const c of activeSem.courses) addOption(c.code, c.title);
    }
    for (const sem of roadmap.semesters) {
      for (const c of sem.courses) addOption(c.code, c.title);
    }
    for (const item of deliverables) addOption(item.courseCode, '');

    return Array.from(map.entries()).map(([code, courseTitle]) => ({
      code,
      title: courseTitle,
    }));
  }, [scheduleItems, roadmap, deliverables]);

  const classTitleLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const opt of classOptions) {
      if (opt.title) map.set(opt.code, opt.title);
    }
    return map;
  }, [classOptions]);

  const activeBacklogClassCodes = useMemo(() => {
    const codes = new Set<string>();
    for (const item of deliverables) {
      const code = item.courseCode.trim().toUpperCase();
      if (!isMiscCode(code)) codes.add(code);
    }
    return Array.from(codes).sort();
  }, [deliverables]);

  const stats = useMemo(() => {
    const total = deliverables.length;
    const completed = deliverables.filter((d) => d.completed).length;
    const pendingItems = deliverables.filter((d) => !d.completed);
    const pending = pendingItems.length;
    const pendingMisc = pendingItems.filter((d) => isMiscCode(d.courseCode)).length;
    return {
      total,
      completed,
      pending,
      pendingClass: pending - pendingMisc,
      pendingMisc,
    };
  }, [deliverables]);

  const filtered = useMemo(() => {
    const list = deliverables.filter((item) => {
      const misc = isMiscCode(item.courseCode);
      if (scopeFilter === 'classes' && misc) return false;
      if (scopeFilter === 'misc' && !misc) return false;
      if (
        scopeFilter !== 'misc' &&
        selectedClassFilter !== 'ALL' &&
        item.courseCode.trim().toUpperCase() !== selectedClassFilter
      ) {
        return false;
      }
      if (statusFilter === 'pending' && item.completed) return false;
      if (statusFilter === 'completed' && !item.completed) return false;
      return true;
    });
    return sortBacklogs(list);
  }, [deliverables, scopeFilter, selectedClassFilter, statusFilter]);

  const groupedSections = useMemo(() => {
    const groupMap = new Map<string, DeliverableItem[]>();
    for (const item of filtered) {
      const key = isMiscCode(item.courseCode)
        ? 'MISC'
        : item.courseCode.trim().toUpperCase();
      const existing = groupMap.get(key) ?? [];
      existing.push(item);
      groupMap.set(key, existing);
    }

    const keys = Array.from(groupMap.keys()).sort((a, b) => {
      if (a === 'MISC') return 1;
      if (b === 'MISC') return -1;
      return a.localeCompare(b);
    });

    return keys.map((key) => {
      const items = sortBacklogs(groupMap.get(key) ?? []);
      return {
        key,
        label: key === 'MISC' ? 'Miscellaneous' : key,
        subtitle:
          key === 'MISC' ? 'Errands, org work & general tasks' : classTitleLookup.get(key) || '',
        items,
        pendingCount: items.filter((i) => !i.completed).length,
      };
    });
  }, [filtered, classTitleLookup]);

  const handleQuickAddForGroup = (groupKey: string) => {
    setTargetType(groupKey);
    if (groupKey !== '__CUSTOM__') {
      setCustomClassCode('');
    }
    titleInputRef.current?.focus();
    titleInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleSeedFromTerm = () => {
    const samples = createSampleDeliverablesFromRoadmap(roadmap);
    if (samples.length > 0) {
      onBulkAddDeliverables(samples, 'Sample Backlogs');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
            AdDUssistant · Student To-Do List
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            Backlogs
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
            Track pending work for specific classes alongside miscellaneous errands, org tasks, and personal reminders.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stats.completed > 0 && (
            <button
              type="button"
              onClick={onClearCompleted}
              className="px-3.5 py-2 text-xs font-medium text-[#475569] dark:text-slate-300 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:text-[#DC2626] dark:hover:text-rose-400 hover:border-[#DC2626]/40 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear Done ({stats.completed})</span>
            </button>
          )}

          {deliverables.length === 0 && (
            <button
              type="button"
              onClick={handleSeedFromTerm}
              className="px-4 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:border-[#0A2240]/40 dark:hover:border-slate-500 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Seed Sample Backlogs</span>
            </button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[88px] flex flex-col justify-between">
          <span className="text-xs text-[#475569] dark:text-slate-400">Pending Tasks</span>
          <span className="font-mono text-2xl font-bold text-[#0A2240] dark:text-slate-100 tabular-nums">
            {stats.pending}
          </span>
        </div>
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[88px] flex flex-col justify-between">
          <span className="text-xs text-[#475569] dark:text-slate-400">Class Backlogs</span>
          <span className="font-mono text-2xl font-bold text-[#003380] dark:text-blue-400 tabular-nums">
            {stats.pendingClass}
          </span>
        </div>
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[88px] flex flex-col justify-between">
          <span className="text-xs text-[#475569] dark:text-slate-400">Miscellaneous</span>
          <span className="font-mono text-2xl font-bold text-[#0A2240] dark:text-slate-100 tabular-nums">
            {stats.pendingMisc}
          </span>
        </div>
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[88px] flex flex-col justify-between">
          <span className="text-xs text-[#059669] dark:text-emerald-400 font-medium">
            Completed
          </span>
          <span className="font-mono text-2xl font-bold text-[#059669] dark:text-emerald-400 tabular-nums">
            {stats.completed}
          </span>
        </div>
      </div>

      <BacklogForm
        classOptions={classOptions}
        targetType={targetType}
        customClassCode={customClassCode}
        titleInputRef={titleInputRef}
        onTargetTypeChange={setTargetType}
        onCustomClassCodeChange={setCustomClassCode}
        onAddDeliverable={onAddDeliverable}
      />

      {/* Filter & View Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-0.5 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
            {SCOPE_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setScopeFilter(tab.id);
                  if (tab.id === 'misc') setSelectedClassFilter('ALL');
                }}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  scopeFilter === tab.id
                    ? 'bg-[#0A2240] dark:bg-blue-600 text-white'
                    : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {scopeFilter !== 'misc' && activeBacklogClassCodes.length > 0 && (
            <select
              aria-label="Filter by class"
              value={selectedClassFilter}
              onChange={(e) => setSelectedClassFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
            >
              <option value="ALL">All classes</option>
              {activeBacklogClassCodes.map((code) => (
                <option key={code} value={code}>
                  {code}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-0.5 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? 'bg-[#0A2240] dark:bg-blue-600 text-white'
                    : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-0.5 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('grouped')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                viewMode === 'grouped'
                  ? 'bg-[#0A2240] dark:bg-blue-600 text-white'
                  : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" aria-hidden="true" />
              <span>By Class</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('urgency')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors inline-flex items-center gap-1.5 whitespace-nowrap ${
                viewMode === 'urgency'
                  ? 'bg-[#0A2240] dark:bg-blue-600 text-white'
                  : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" aria-hidden="true" />
              <span>By Priority</span>
            </button>
          </div>
        </div>
      </div>

      {/* Backlog Content */}
      {filtered.length === 0 ? (
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-12 text-center space-y-2">
          <p className="text-sm font-medium text-[#0A2240] dark:text-slate-100">
            No backlogs matching this view.
          </p>
          <p className="text-xs text-[#475569] dark:text-slate-400 max-w-md mx-auto">
            Add a class task or miscellaneous to-do above to keep your queue organized.
          </p>
        </div>
      ) : viewMode === 'grouped' ? (
        <div className="space-y-4">
          {groupedSections.map((group) => (
            <section
              key={group.key}
              className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden"
            >
              <div className="px-4 py-3 bg-[#F8FAFC] dark:bg-[#131D33] border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex items-baseline gap-2.5">
                  <h2
                    className={`text-sm font-bold ${
                      group.key === 'MISC'
                        ? 'text-[#0A2240] dark:text-slate-100'
                        : 'font-mono text-[#0A2240] dark:text-slate-100'
                    }`}
                  >
                    {group.label}
                  </h2>
                  {group.subtitle && (
                    <span className="text-xs text-[#475569] dark:text-slate-400 truncate">
                      {group.subtitle}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                    {group.pendingCount} pending
                  </span>
                  <button
                    type="button"
                    onClick={() => handleQuickAddForGroup(group.key)}
                    className="text-xs font-medium text-[#003380] dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" aria-hidden="true" />
                    <span>Add task</span>
                  </button>
                </div>
              </div>

              <div className="divide-y divide-[#E2E8F0]/70 dark:divide-slate-800">
                {group.items.map((item) => (
                  <BacklogItemRow
                    key={item.id}
                    item={item}
                    showCourseTag={false}
                    todayIso={todayIso}
                    onToggle={onToggleDeliverable}
                    onCyclePriority={onCyclePriority}
                    onDelete={onDeleteDeliverable}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y divide-[#E2E8F0]/70 dark:divide-slate-800 overflow-hidden">
          {filtered.map((item) => (
            <BacklogItemRow
              key={item.id}
              item={item}
              showCourseTag={true}
              todayIso={todayIso}
              onToggle={onToggleDeliverable}
              onCyclePriority={onCyclePriority}
              onDelete={onDeleteDeliverable}
            />
          ))}
        </div>
      )}
    </div>
  );
}
