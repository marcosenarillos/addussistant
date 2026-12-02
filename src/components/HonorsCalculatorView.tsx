import { useMemo, useState } from 'react';
import { AlertTriangle, Award, Calculator, CheckCircle2 } from 'lucide-react';
import {
  calculateTargetQpiProjection,
  formatQpi,
  formatUnits,
} from '../lib/qpiEngine';
import type { RoadmapSummary, SemesterHonorStanding } from '../types/qpi';

interface HonorsCalculatorViewProps {
  summary: RoadmapSummary;
  onGoToPlanner: () => void;
}

const MAX_QPI = 4.0;
const DEFAULT_FALLBACK_TARGET_QPI = 3.4;
const DEFAULT_REMAINING_UNITS = '36';

const TARGET_PRESETS = [
  { label: 'Cum Laude', qpi: 3.4 },
  { label: 'Magna Cum Laude', qpi: 3.6 },
  { label: 'Summa Cum Laude', qpi: 3.8 },
];

const HONOR_STANDING_TEXT_CLASSES: Record<SemesterHonorStanding, string> = {
  "President's List": 'text-[#059669] dark:text-emerald-400',
  "Dean's List": 'text-[#059669] dark:text-emerald-400',
  'Ineligible (F/FD)': 'text-[#DC2626] dark:text-rose-400',
  'Below 15 Units': 'text-[#D97706] dark:text-amber-400',
  'Regular Standing': 'text-[#475569] dark:text-slate-400',
  Pending: 'text-[#475569] dark:text-slate-400',
};

export function HonorsCalculatorView({ summary, onGoToPlanner }: HonorsCalculatorViewProps) {
  const [targetQpi, setTargetQpi] = useState<string>('3.60');
  const [remainingUnitsInput, setRemainingUnitsInput] = useState<string>(
    summary.remainingQpiUnits > 0 ? String(summary.remainingQpiUnits) : DEFAULT_REMAINING_UNITS,
  );

  const parsedTarget = Number.parseFloat(targetQpi);
  const parsedRemaining = Number.parseFloat(remainingUnitsInput);

  const projection = useMemo(() => {
    const t = Number.isFinite(parsedTarget)
      ? Math.min(MAX_QPI, Math.max(0, parsedTarget))
      : DEFAULT_FALLBACK_TARGET_QPI;
    const r = Number.isFinite(parsedRemaining) ? Math.max(0, parsedRemaining) : 0;
    return calculateTargetQpiProjection(
      summary.totalQualityPoints,
      summary.totalGradedUnits,
      r,
      t,
    );
  }, [summary.totalQualityPoints, summary.totalGradedUnits, parsedTarget, parsedRemaining]);

  const gradedSemesters = summary.orderedSemesterSummaries.filter((s) => s.qpi !== null);

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            AdDU Honors &amp; Target QPI Planner
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
            Track eligibility for President&apos;s List (3.70–4.00), Dean&apos;s List (3.40–3.69), and Latin Honors under Ateneo de Davao University standards.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoToPlanner}
          className="px-4 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-[#F8FAFC] dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          Back to Grade Planner
        </button>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-slate-900 min-h-[124px] flex flex-col justify-between">
          <div className="text-xs text-[#475569] dark:text-slate-400">Cumulative QPI</div>
          <div className="mt-1 font-mono text-3xl font-semibold text-[#0A2240] dark:text-slate-100 tabular-nums">
            {formatQpi(summary.cumulativeQpi, 3)}
          </div>
          <div className="mt-1 text-xs text-[#475569] dark:text-slate-400 tabular-nums">
            {formatUnits(summary.totalGradedUnits)} graded units
          </div>
        </div>

        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-slate-900 min-h-[124px] flex flex-col justify-between">
          <div className="text-xs text-[#475569] dark:text-slate-400">Latin Honors Standing</div>
          <div className="mt-1 text-lg font-semibold leading-snug text-[#0A2240] dark:text-slate-100">
            {summary.latinHonorStanding}
          </div>
          <div className="mt-1 text-xs text-[#475569] dark:text-slate-400">
            {summary.hasFailureHistory ? 'Blocked by F/FD history' : 'Zero F/FD record'}
          </div>
        </div>

        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-slate-900 min-h-[124px] flex flex-col justify-between">
          <div className="text-xs text-[#475569] dark:text-slate-400">President&apos;s List Terms</div>
          <div className="mt-1 font-mono text-3xl font-semibold text-[#0A2240] dark:text-slate-100 tabular-nums">
            {summary.presidentsListCount}
          </div>
          <div className="mt-1 text-xs text-[#475569] dark:text-slate-400">
            3.70–4.00 · ≥ 15 units
          </div>
        </div>

        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-5 bg-white dark:bg-slate-900 min-h-[124px] flex flex-col justify-between">
          <div className="text-xs text-[#475569] dark:text-slate-400">Dean&apos;s List Terms</div>
          <div className="mt-1 font-mono text-3xl font-semibold text-[#0A2240] dark:text-slate-100 tabular-nums">
            {summary.deansListCount}
          </div>
          <div className="mt-1 text-xs text-[#475569] dark:text-slate-400">
            3.40–3.69 · ≥ 15 units
          </div>
        </div>
      </div>

      {/* Main Split: Target QPI Calculator + Trajectory */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Target QPI Calculator */}
        <div className="lg:col-span-5 border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-center gap-2">
            <Calculator className="w-4 h-4 text-[#0A2240] dark:text-blue-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[#0A2240] dark:text-slate-100">
              Target QPI Planner
            </h2>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-[#475569] dark:text-slate-400">
              Quick Honor Tier Target
            </label>
            <div className="flex flex-wrap gap-2">
              {TARGET_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setTargetQpi(preset.qpi.toFixed(2))}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    Math.abs(parsedTarget - preset.qpi) < 0.005
                      ? 'bg-[#0A2240] dark:bg-blue-600 text-white border-[#0A2240] dark:border-blue-600'
                      : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#0A2240] dark:text-slate-200 border-[#E2E8F0] dark:border-slate-700 hover:border-[#0A2240]/40 dark:hover:border-slate-500'
                  }`}
                >
                  {preset.label} ({preset.qpi.toFixed(2)})
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="target-qpi-input"
                className="block text-xs font-medium text-[#475569] dark:text-slate-400 mb-1.5"
              >
                Target Cumulative QPI
              </label>
              <input
                id="target-qpi-input"
                type="number"
                min={0}
                max={4}
                step={0.01}
                value={targetQpi}
                onChange={(e) => setTargetQpi(e.target.value)}
                className="w-full px-3 py-2 font-mono text-sm bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500 tabular-nums"
              />
            </div>

            <div>
              <label
                htmlFor="remaining-units-input"
                className="block text-xs font-medium text-[#475569] dark:text-slate-400 mb-1.5"
              >
                Remaining QPI Units
              </label>
              <input
                id="remaining-units-input"
                type="number"
                min={0}
                max={300}
                step={1}
                value={remainingUnitsInput}
                onChange={(e) => setRemainingUnitsInput(e.target.value)}
                className="w-full px-3 py-2 font-mono text-sm bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500 tabular-nums"
              />
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#131D33] border border-[#E2E8F0] dark:border-slate-800">
            <div className="text-xs text-[#475569] dark:text-slate-400">
              Required Average QPI on Remaining Units
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-3">
              <span className="font-mono text-3xl font-semibold text-[#0A2240] dark:text-slate-100 tabular-nums">
                {projection.requiredQpi === null ? '—' : projection.requiredQpi.toFixed(3)}
              </span>
              {projection.status === 'achievable' && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#059669] dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Achievable
                </span>
              )}
              {projection.status === 'already-met' && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#059669] dark:text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  Already Met
                </span>
              )}
              {projection.status === 'impossible' && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] dark:text-rose-400">
                  <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                  Exceeds 4.000
                </span>
              )}
            </div>
            {projection.projectedMaxQpi !== null && (
              <p className="mt-2 text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                Maximum possible cumulative QPI if you earn 4.00 across {remainingUnitsInput || '0'} units:{' '}
                <span className="font-mono font-medium text-[#0A2240] dark:text-slate-100">
                  {projection.projectedMaxQpi.toFixed(3)}
                </span>
              </p>
            )}
          </div>
        </div>

        {/* Semester QPI Trajectory & Audit Table */}
        <div className="lg:col-span-7 border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
          <div className="px-6 py-4 border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#131D33]">
            <h2 className="text-base font-semibold text-[#0A2240] dark:text-slate-100">
              Semestral QPI Trajectory &amp; Honors Audit
            </h2>
          </div>

          {gradedSemesters.length === 0 ? (
            <div className="px-6 py-12 text-center text-sm text-[#475569] dark:text-slate-400">
              Enter grades in at least one semester to inspect your QPI trajectory and honors eligibility.
            </div>
          ) : (
            <div className="p-6 space-y-6">
              {/* Minimalist Bar Trajectory */}
              <div className="space-y-3">
                {gradedSemesters.map((sem) => {
                  const pct = sem.qpi !== null ? (sem.qpi / MAX_QPI) * 100 : 0;
                  const qualifies =
                    sem.honorStanding === "President's List" ||
                    sem.honorStanding === "Dean's List";
                  return (
                    <div key={sem.semesterId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#0A2240] dark:text-slate-200">
                          {sem.label}
                        </span>
                        <span className="font-mono tabular-nums text-[#0A2240] dark:text-slate-100 font-semibold">
                          {formatQpi(sem.qpi, 3)} · {formatUnits(sem.gradedUnits)}u
                        </span>
                      </div>
                      <div className="relative h-2.5 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-full overflow-hidden">
                        <div
                          className={`h-full transition-all duration-200 ${
                            qualifies
                              ? 'bg-[#003380] dark:bg-blue-500'
                              : 'bg-[#475569] dark:bg-slate-500'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Audit Table */}
              <div className="overflow-x-auto border-t border-[#E2E8F0] dark:border-slate-800 pt-4">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-[11px] font-medium text-[#475569] dark:text-slate-400">
                      <th className="py-2 pr-3">Term</th>
                      <th className="py-2 px-3 text-right">Graded Units</th>
                      <th className="py-2 px-3 text-right">QPI</th>
                      <th className="py-2 pl-3 text-right">Standing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-slate-800/80">
                    {gradedSemesters.map((sem) => (
                      <tr key={sem.semesterId}>
                        <td className="py-2.5 pr-3 font-medium text-[#0A2240] dark:text-slate-100">
                          {sem.label}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                          {formatUnits(sem.gradedUnits)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono text-xs font-semibold text-[#0A2240] dark:text-slate-100 tabular-nums">
                          {formatQpi(sem.qpi, 3)}
                        </td>
                        <td className="py-2.5 pl-3 text-right text-xs">
                          <span
                            className={`inline-flex items-center gap-1 font-medium ${HONOR_STANDING_TEXT_CLASSES[sem.honorStanding]}`}
                          >
                            {(sem.honorStanding === "President's List" ||
                              sem.honorStanding === "Dean's List") && (
                              <Award className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            {sem.honorStanding}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
