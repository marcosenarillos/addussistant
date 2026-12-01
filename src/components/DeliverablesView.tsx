import { useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Flag,
  FolderKanban,
  ListChecks,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { createClientId } from '../lib/qpiEngine';
import { createSampleDeliverablesFromRoadmap } from '../lib/suiteEngine';
import type { RoadmapState } from '../types/qpi';
import type {
  BacklogPriority,
  DeliverableItem,
  ScheduleItem,
} from '../types/suite';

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

const PRIORITY_RANK: Record<BacklogPriority, number> = {
  High: 0,
  Normal: 1,
  Low: 2,
};

function isMiscCode(code: string): boolean {
  const norm = code.trim().toUpperCase();
  return !norm || norm === 'MISC' || norm === 'GENERAL';
}

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDueDateDisplay(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[2]}/${match[3]}/${match[1]}`;
}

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
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<BacklogPriority>('Normal');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [showNoteField, setShowNoteField] = useState(false);

  const titleInputRef = useRef<HTMLInputElement>(null);
  const todayIso = useMemo(() => getTodayIso(), []);

  // Collect class options from Schedule first, then active/all Roadmap courses
  const classOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of scheduleItems) {
      const code = s.courseCode.trim().toUpperCase();
      if (code && !isMiscCode(code) && !map.has(code)) {
        map.set(code, s.courseTitle.trim());
      }
    }
    const activeSem =
      roadmap.semesters.find((sem) => sem.courses.some((c) => !c.grade)) ??
      roadmap.semesters[0];
    if (activeSem) {
      for (const c of activeSem.courses) {
        const code = c.code.trim().toUpperCase();
        if (code && !isMiscCode(code) && !map.has(code)) {
          map.set(code, c.title.trim());
        }
      }
    }
    for (const sem of roadmap.semesters) {
      for (const c of sem.courses) {
        const code = c.code.trim().toUpperCase();
        if (code && !isMiscCode(code) && !map.has(code)) {
          map.set(code, c.title.trim());
        }
      }
    }
    for (const item of deliverables) {
      const code = item.courseCode.trim().toUpperCase();
      if (code && !isMiscCode(code) && !map.has(code)) {
        map.set(code, '');
      }
    }
    return Array.from(map.entries()).map(([code, courseTitle]) => ({
      code,
      title: courseTitle,
    }));
  }, [scheduleItems, roadmap.semesters, deliverables]);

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
    const pendingClass = pending - pendingMisc;
    return {
      total,
      completed,
      pending,
      pendingClass,
      pendingMisc,
    };
  }, [deliverables]);

  const sortBacklogs = (list: DeliverableItem[]) => {
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      const pA = PRIORITY_RANK[a.priority ?? 'Normal'];
      const pB = PRIORITY_RANK[b.priority ?? 'Normal'];
      if (pA !== pB) return pA - pB;
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return a.title.localeCompare(b.title);
    });
  };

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
      const pendingCount = items.filter((i) => !i.completed).length;
      return {
        key,
        label: key === 'MISC' ? 'Miscellaneous' : key,
        subtitle: key === 'MISC' ? 'Errands, org work & general tasks' : classTitleLookup.get(key) || '',
        items,
        pendingCount,
      };
    });
  }, [filtered, classTitleLookup]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    const resolvedCode =
      targetType === '__CUSTOM__'
        ? (customClassCode.trim().toUpperCase() || 'MISC').slice(0, 32)
        : targetType;

    onAddDeliverable({
      id: createClientId('deliv'),
      courseCode: resolvedCode,
      title: title.trim().slice(0, 140),
      priority,
      notes: notes.trim().slice(0, 200),
      period: 'Midterms',
      dueDate: dueDate.slice(0, 20),
      weightPercent: 0,
      completed: false,
      formationHours: 0,
    });

    setTitle('');
    setDueDate('');
    setNotes('');
    setShowNoteField(false);
  };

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

  const renderBacklogRow = (item: DeliverableItem, showCourseTag: boolean) => {
    const itemPriority: BacklogPriority = item.priority ?? 'Normal';
    const misc = isMiscCode(item.courseCode);
    const isOverdue = Boolean(item.dueDate && !item.completed && item.dueDate < todayIso);
    const formattedDueDate = item.dueDate ? formatDueDateDisplay(item.dueDate) : '';

    return (
      <div
        key={item.id}
        className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F8FAFC]/60 dark:hover:bg-slate-800/40 transition-colors"
      >
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => onToggleDeliverable(item.id)}
            aria-label={item.completed ? 'Mark as pending' : 'Mark as completed'}
            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
              item.completed
                ? 'bg-[#059669] dark:bg-emerald-600 border-[#059669] dark:border-emerald-600 text-white'
                : 'border-[#CBD5E1] dark:border-slate-600 bg-white dark:bg-slate-800 text-transparent hover:border-[#0A2240] dark:hover:border-slate-400'
            }`}
          >
            {item.completed ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Circle className="w-3 h-3" aria-hidden="true" />
            )}
          </button>

          <div className="min-w-0 flex-1">
            <div
              className={`text-sm font-medium break-words ${
                item.completed
                  ? 'line-through text-[#475569] dark:text-slate-500'
                  : 'text-[#0A2240] dark:text-slate-100'
              }`}
            >
              {item.title}
            </div>

            {item.notes && (
              <p className="mt-0.5 text-xs text-[#475569] dark:text-slate-400 break-words">
                {item.notes}
              </p>
            )}

            <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#475569] dark:text-slate-400">
              {showCourseTag && (
                <span className="font-mono font-semibold text-[#0A2240] dark:text-slate-200">
                  {misc ? 'Misc' : item.courseCode}
                </span>
              )}

              {item.dueDate && (
                <>
                  {showCourseTag && <span aria-hidden="true">·</span>}
                  <span
                    className={`font-mono ${
                      isOverdue
                        ? 'text-[#DC2626] dark:text-rose-400 font-semibold'
                        : 'text-[#475569] dark:text-slate-400'
                    }`}
                  >
                    {isOverdue ? `Overdue (${formattedDueDate})` : `Due ${formattedDueDate}`}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onCyclePriority(item.id)}
            title="Click to cycle priority (Normal → High → Low)"
            className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md border transition-colors ${
              itemPriority === 'High'
                ? 'border-[#DC2626]/30 dark:border-rose-500/40 text-[#DC2626] dark:text-rose-400 bg-[#DC2626]/5 dark:bg-rose-500/10'
                : itemPriority === 'Low'
                  ? 'border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-500 bg-[#F8FAFC] dark:bg-slate-800/60'
                  : 'border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 bg-white dark:bg-slate-800/60 hover:border-[#0A2240]/30'
            }`}
          >
            <Flag className="w-3 h-3" aria-hidden="true" />
            <span>{itemPriority}</span>
          </button>

          <span
            className={`hidden sm:inline-flex items-center gap-1 text-xs font-medium min-w-[64px] justify-end ${
              item.completed
                ? 'text-[#059669] dark:text-emerald-400'
                : 'text-[#475569] dark:text-slate-400'
            }`}
          >
            {item.completed && (
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{item.completed ? 'Done' : 'Pending'}</span>
          </span>

          <button
            type="button"
            onClick={() => onDeleteDeliverable(item.id)}
            aria-label={`Delete ${item.title}`}
            className="p-1.5 text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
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

      {/* KPI Row (equal-height cards) */}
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

      {/* Add Backlog Form */}
      <form
        onSubmit={handleSubmit}
        className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#131D33] p-5 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
              Task / To-do
            </label>
            <input
              ref={titleInputRef}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Finish Lab 3, submit clearance, review slides"
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
            />
          </div>

          <div className="md:col-span-3">
            <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
              Class or Miscellaneous
            </label>
            {targetType === '__CUSTOM__' ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={customClassCode}
                  onChange={(e) => setCustomClassCode(e.target.value)}
                  placeholder="e.g. CS 2136"
                  className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    setTargetType('MISC');
                    setCustomClassCode('');
                  }}
                  className="px-2.5 py-2 text-xs font-medium text-[#475569] dark:text-slate-300 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:text-[#0A2240] shrink-0"
                >
                  List
                </button>
              </div>
            ) : (
              <select
                value={targetType}
                onChange={(e) => setTargetType(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
              >
                <option value="MISC">Miscellaneous (No class)</option>
                {classOptions.length > 0 && (
                  <optgroup label="Your Classes">
                    {classOptions.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.title ? `${c.code} — ${c.title}` : c.code}
                      </option>
                    ))}
                  </optgroup>
                )}
                <option value="__CUSTOM__">+ Other class code…</option>
              </select>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
              Priority
            </label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as BacklogPriority)}
              className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
            >
              <option value="High">High</option>
              <option value="Normal">Normal</option>
              <option value="Low">Low</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
              Due Date (Optional)
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
            />
          </div>

          <div className="md:col-span-1">
            <button
              type="submit"
              disabled={!title.trim()}
              className="w-full py-2 px-3 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Add</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          {showNoteField ? (
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note (e.g. Submit on Daigler, bring printed copy)"
              className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowNoteField(true)}
              className="text-[11px] font-medium text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-200 transition-colors"
            >
              + Add optional note
            </button>
          )}
        </div>
      </form>

      {/* Filter & View Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-0.5 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
            {[
              { id: 'all', label: 'All' },
              { id: 'classes', label: 'Classes' },
              { id: 'misc', label: 'Miscellaneous' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  const nextScope = tab.id as 'all' | 'classes' | 'misc';
                  setScopeFilter(nextScope);
                  if (nextScope === 'misc') setSelectedClassFilter('ALL');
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
            {[
              { id: 'all', label: 'All' },
              { id: 'pending', label: 'Pending' },
              { id: 'completed', label: 'Done' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id as 'all' | 'pending' | 'completed')}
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
                {group.items.map((item) => renderBacklogRow(item, false))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y divide-[#E2E8F0]/70 dark:divide-slate-800 overflow-hidden">
          {filtered.map((item) => renderBacklogRow(item, true))}
        </div>
      )}
    </div>
  );
}
