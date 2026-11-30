import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Circle,
  Clock,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { createClientId } from '../lib/qpiEngine';
import { createSampleDeliverablesFromRoadmap } from '../lib/suiteEngine';
import type { RoadmapState } from '../types/qpi';
import type { DeliverableItem, DeliverablePeriod } from '../types/suite';

interface DeliverablesViewProps {
  roadmap: RoadmapState;
  deliverables: DeliverableItem[];
  formationGoalHours: number;
  onAddDeliverable: (item: DeliverableItem) => void;
  onToggleDeliverable: (id: string) => void;
  onDeleteDeliverable: (id: string) => void;
  onUpdateFormationGoalHours: (hours: number) => void;
  onBulkAddDeliverables: (items: DeliverableItem[], label: string) => void;
}

const PERIODS: DeliverablePeriod[] = [
  'Prelims',
  'Midterms',
  'Pre-finals',
  'Finals',
  'Formation',
];

export function DeliverablesView({
  roadmap,
  deliverables,
  formationGoalHours,
  onAddDeliverable,
  onToggleDeliverable,
  onDeleteDeliverable,
  onUpdateFormationGoalHours,
  onBulkAddDeliverables,
}: DeliverablesViewProps) {
  const [periodFilter, setPeriodFilter] = useState<'ALL' | DeliverablePeriod>('ALL');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');

  const [courseCode, setCourseCode] = useState('');
  const [title, setTitle] = useState('');
  const [period, setPeriod] = useState<DeliverablePeriod>('Midterms');
  const [dueDate, setDueDate] = useState('');
  const [weightPercent, setWeightPercent] = useState<number>(20);
  const [formationHours, setFormationHours] = useState<number>(0);

  const stats = useMemo(() => {
    const total = deliverables.length;
    const completed = deliverables.filter((d) => d.completed).length;
    const pending = total - completed;
    const completedFormationHours = deliverables
      .filter((d) => d.period === 'Formation' && d.completed)
      .reduce((sum, d) => sum + (d.formationHours || 0), 0);
    const loggedFormationHours = deliverables
      .filter((d) => d.period === 'Formation')
      .reduce((sum, d) => sum + (d.formationHours || 0), 0);
    return {
      total,
      completed,
      pending,
      completedFormationHours,
      loggedFormationHours,
    };
  }, [deliverables]);

  const filtered = useMemo(() => {
    return deliverables
      .filter((item) => {
        if (periodFilter !== 'ALL' && item.period !== periodFilter) return false;
        if (statusFilter === 'pending' && item.completed) return false;
        if (statusFilter === 'completed' && !item.completed) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.completed !== b.completed) return a.completed ? 1 : -1;
        if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
        if (a.dueDate) return -1;
        if (b.dueDate) return 1;
        return PERIODS.indexOf(a.period) - PERIODS.indexOf(b.period);
      });
  }, [deliverables, periodFilter, statusFilter]);

  const roadmapCodes = useMemo(() => {
    const set = new Set<string>();
    for (const sem of roadmap.semesters) {
      for (const c of sem.courses) {
        if (c.code.trim()) set.add(c.code.trim().toUpperCase());
      }
    }
    return Array.from(set);
  }, [roadmap.semesters]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddDeliverable({
      id: createClientId('deliv'),
      courseCode: (courseCode.trim() || 'GENERAL').toUpperCase().slice(0, 32),
      title: title.trim().slice(0, 140),
      period,
      dueDate: dueDate.slice(0, 20),
      weightPercent:
        period === 'Formation'
          ? 0
          : Math.max(0, Math.min(100, Number(weightPercent) || 0)),
      completed: false,
      formationHours:
        period === 'Formation'
          ? Math.max(0, Math.min(200, Number(formationHours) || 0))
          : 0,
    });
    setTitle('');
    setDueDate('');
  };

  const handleSeedFromTerm = () => {
    const samples = createSampleDeliverablesFromRoadmap(roadmap);
    if (samples.length > 0) {
      onBulkAddDeliverables(samples, 'Active Term Starters');
    }
  };

  const formationPct = Math.min(
    100,
    Math.round((stats.completedFormationHours / Math.max(1, formationGoalHours)) * 100),
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
            Ateneo de Davao University · Term Assessment &amp; Formation Planner
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            Term Deliverable &amp; Exam Planner
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
            Organize exams, papers, and capstone requirements across Prelims, Midterms, Pre-finals, Finals, and NSTP/ASF formation hours.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSeedFromTerm}
          className="px-4 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:border-[#0A2240]/40 dark:hover:border-slate-500 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Seed Term Starters</span>
        </button>
      </div>

      {/* KPI & NSTP/ASF Formation Hours Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6 grid grid-cols-3 gap-3 items-stretch">
          <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[92px] flex flex-col justify-between">
            <span className="text-xs text-[#475569] dark:text-slate-400">Pending</span>
            <span className="font-mono text-2xl font-bold text-[#0A2240] dark:text-slate-100 tabular-nums">
              {stats.pending}
            </span>
          </div>
          <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[92px] flex flex-col justify-between">
            <span className="text-xs text-[#059669] dark:text-emerald-400 font-medium">
              Completed
            </span>
            <span className="font-mono text-2xl font-bold text-[#059669] dark:text-emerald-400 tabular-nums">
              {stats.completed}
            </span>
          </div>
          <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[92px] flex flex-col justify-between">
            <span className="text-xs text-[#475569] dark:text-slate-400">Total Logged</span>
            <span className="font-mono text-2xl font-bold text-[#0A2240] dark:text-slate-100 tabular-nums">
              {stats.total}
            </span>
          </div>
        </div>

        {/* NSTP / ASF Formation Hours Bar */}
        <div className="lg:col-span-6 border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#131D33] p-4 min-h-[92px] flex flex-col justify-between gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-[#0A2240] dark:text-slate-100 inline-flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-[#003380] dark:text-blue-400" aria-hidden="true" />
              NSTP / ASF Formation Hours
            </span>
            <div className="flex items-center gap-2 font-mono tabular-nums">
              <span className="text-[#0A2240] dark:text-slate-100 font-semibold">
                {stats.completedFormationHours}h
              </span>
              <span className="text-[#475569] dark:text-slate-400">/ Target:</span>
              <input
                type="number"
                min={1}
                max={300}
                aria-label="Formation goal hours"
                value={formationGoalHours}
                onChange={(e) => onUpdateFormationGoalHours(Number(e.target.value) || 40)}
                className="w-16 px-2 py-0.5 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded text-[#0A2240] dark:text-slate-100 text-right"
              />
              <span className="text-[#475569] dark:text-slate-400">h</span>
            </div>
          </div>

          <div className="h-2 w-full bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#0A2240] dark:bg-blue-500 transition-all duration-200"
              style={{ width: `${formationPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* Add Deliverable Form */}
      <form
        onSubmit={handleSubmit}
        className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-2">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            Course
          </label>
          <input
            type="text"
            list="deliv-course-codes"
            value={courseCode}
            onChange={(e) => setCourseCode(e.target.value)}
            placeholder="e.g. CS 2136"
            className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
          />
          <datalist id="deliv-course-codes">
            {roadmapCodes.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>

        <div className="md:col-span-3">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            Deliverable or Exam Title
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Midterm Practical Exam"
            className="w-full px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
          />
        </div>

        <div className="md:col-span-2">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            AdDU Term Period
          </label>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as DeliverablePeriod)}
            className="w-full px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
          >
            {PERIODS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            Due Date
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
          />
        </div>

        <div className="md:col-span-1">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            {period === 'Formation' ? 'Hours' : 'Weight %'}
          </label>
          {period === 'Formation' ? (
            <input
              type="number"
              min={0}
              max={200}
              value={formationHours}
              onChange={(e) => setFormationHours(Number(e.target.value))}
              className="w-full px-2.5 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none"
            />
          ) : (
            <input
              type="number"
              min={0}
              max={100}
              value={weightPercent}
              onChange={(e) => setWeightPercent(Number(e.target.value))}
              className="w-full px-2.5 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none"
            />
          )}
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={!title.trim()}
            className="w-full py-2 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Task</span>
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg">
          {(['ALL', ...PERIODS] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriodFilter(p)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                periodFilter === p
                  ? 'bg-[#0A2240] dark:bg-blue-600 text-white'
                  : 'text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100'
              }`}
            >
              {p === 'ALL' ? 'All Periods' : p}
            </button>
          ))}
        </div>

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
      </div>

      {/* Deliverable List */}
      <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y divide-[#E2E8F0]/70 dark:divide-slate-800 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#475569] dark:text-slate-400">
            No deliverables matching this filter. Add an exam, project, or NSTP/ASF formation task above.
          </div>
        ) : (
          filtered.map((item) => (
            <div
              key={item.id}
              className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F8FAFC]/60 dark:hover:bg-slate-800/40 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onToggleDeliverable(item.id)}
                  aria-label={item.completed ? 'Mark as pending' : 'Mark as completed'}
                  className={`w-6 h-6 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    item.completed
                      ? 'bg-[#059669] dark:bg-emerald-600 border-[#059669] dark:border-emerald-600 text-white'
                      : 'border-[#CBD5E1] dark:border-slate-600 bg-white dark:bg-slate-800 text-transparent hover:border-[#0A2240]'
                  }`}
                >
                  {item.completed ? (
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Circle className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>

                <div className="min-w-0">
                  <div
                    className={`text-sm font-medium truncate ${
                      item.completed
                        ? 'line-through text-[#475569] dark:text-slate-500'
                        : 'text-[#0A2240] dark:text-slate-100'
                    }`}
                  >
                    {item.title}
                  </div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-slate-400">
                    <span className="font-mono font-semibold text-[#0A2240] dark:text-slate-200">
                      {item.courseCode}
                    </span>
                    <span>·</span>
                    <span>{item.period}</span>
                    {item.period === 'Formation' && item.formationHours > 0 && (
                      <>
                        <span>·</span>
                        <span className="font-mono">{item.formationHours}h logged</span>
                      </>
                    )}
                    {item.period !== 'Formation' && item.weightPercent > 0 && (
                      <>
                        <span>·</span>
                        <span className="font-mono">{item.weightPercent}% weight</span>
                      </>
                    )}
                    {item.dueDate && (
                      <>
                        <span>·</span>
                        <span className="font-mono">Due {item.dueDate}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <span
                  className={`inline-flex items-center gap-1 text-xs font-medium ${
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
          ))
        )}
      </div>
    </div>
  );
}
