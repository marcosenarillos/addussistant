import { AlertTriangle, Award, CheckCircle2, Download, Share2, Upload } from 'lucide-react';
import { formatQpi, formatUnits } from '../lib/qpiEngine';
import type { RoadmapState, RoadmapSummary } from '../types/qpi';

interface HonorsRailProps {
  roadmap: RoadmapState;
  summary: RoadmapSummary;
  onOpenShareModal: () => void;
  onExportJson: () => void;
  onTriggerImportJson: () => void;
  onOpenHonorsView: () => void;
}

const LATIN_HONOR_THRESHOLDS = [
  { key: 'cum', qpi: 3.4, label: '3.40 Cum', pct: 85, rightPct: 15 },
  { key: 'magna', qpi: 3.6, label: '3.60 Magna', pct: 90, rightPct: 10 },
  { key: 'summa', qpi: 3.8, label: '3.80 Summa', pct: 95, rightPct: 5 },
] as const;

export function HonorsRail({
  roadmap,
  summary,
  onOpenShareModal,
  onExportJson,
  onTriggerImportJson,
  onOpenHonorsView,
}: HonorsRailProps) {
  const qpiPct =
    summary.cumulativeQpi !== null ? Math.min(100, Math.max(0, (summary.cumulativeQpi / 4.0) * 100)) : 0;

  const isHonorEligible =
    summary.latinHonorStanding === 'Summa Cum Laude' ||
    summary.latinHonorStanding === 'Magna Cum Laude' ||
    summary.latinHonorStanding === 'Cum Laude';

  return (
    <aside className="space-y-5 lg:sticky lg:top-24">
      {/* Primary Cumulative QPI Card */}
      <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#475569] dark:text-slate-400">Cumulative QPI</p>
            <div className="mt-1 font-mono text-4xl font-semibold tracking-tight text-[#0A2240] dark:text-slate-100 tabular-nums">
              {formatQpi(summary.cumulativeQpi, 3)}
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs font-medium text-[#475569] dark:text-slate-400">Graded Units</p>
            <div className="mt-1 font-mono text-lg font-semibold text-[#0A2240] dark:text-slate-100 tabular-nums">
              {formatUnits(summary.totalGradedUnits)}
            </div>
          </div>
        </div>

        {/* Clean Proportional Progress Scale toward 4.00 */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-[10px] font-mono text-[#64748B] dark:text-slate-400 tabular-nums mb-1">
            <span>0.00</span>
            <span>4.00</span>
          </div>

          <div
            className="relative h-3 w-full bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-full overflow-hidden"
            role="progressbar"
            aria-label="Cumulative QPI progress from 0.00 to 4.00"
            aria-valuemin={0}
            aria-valuemax={4}
            aria-valuenow={summary.cumulativeQpi ?? 0}
          >
            <div
              className="h-full bg-[#0A2240] dark:bg-blue-500 transition-all duration-200"
              style={{ width: `${qpiPct}%` }}
            />
            {LATIN_HONOR_THRESHOLDS.map((threshold) => {
              const strictlyPast =
                summary.cumulativeQpi !== null && summary.cumulativeQpi > threshold.qpi + 0.01;
              return (
                <div
                  key={threshold.key}
                  title={`${threshold.label} (${threshold.qpi.toFixed(2)})`}
                  aria-hidden="true"
                  className={`absolute inset-y-0 w-[2px] -translate-x-px pointer-events-none ${
                    strictlyPast
                      ? 'bg-white/90 dark:bg-slate-950/90'
                      : 'bg-[#64748B]/80 dark:bg-slate-400/80'
                  }`}
                  style={{ left: `${threshold.pct}%` }}
                />
              );
            })}
          </div>

          <div className="mt-1 space-y-0.5 text-[11px] font-mono tabular-nums">
            {LATIN_HONOR_THRESHOLDS.map((threshold, rowIdx) => {
              const met =
                summary.cumulativeQpi !== null &&
                summary.cumulativeQpi >= threshold.qpi &&
                !summary.hasFailureHistory;
              return (
                <div key={threshold.key} className="relative h-4">
                  {LATIN_HONOR_THRESHOLDS.slice(rowIdx + 1).map((lower) => (
                    <span
                      key={lower.key}
                      aria-hidden="true"
                      className="absolute inset-y-0 w-px bg-[#CBD5E1] dark:bg-slate-700"
                      style={{ left: `${lower.pct}%` }}
                    />
                  ))}
                  <span
                    aria-hidden="true"
                    className="absolute top-0 h-2 w-px bg-[#94A3B8] dark:bg-slate-500"
                    style={{ left: `${threshold.pct}%` }}
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-2 h-px w-1.5 bg-[#94A3B8] dark:bg-slate-500"
                    style={{ right: `${threshold.rightPct}%` }}
                  />
                  <span
                    className={`absolute top-0 leading-4 whitespace-nowrap pr-2 ${
                      met
                        ? 'font-semibold text-[#059669] dark:text-emerald-400'
                        : 'text-[#475569] dark:text-slate-400'
                    }`}
                    style={{ right: `${threshold.rightPct}%` }}
                  >
                    {threshold.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Latin Honors Standing */}
        <div className="mt-5 pt-5 border-t border-[#E2E8F0] dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-[#475569] dark:text-slate-400">Projected Latin Honors</span>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                summary.hasFailureHistory
                  ? 'text-[#DC2626] dark:text-rose-400'
                  : isHonorEligible
                    ? 'text-[#059669] dark:text-emerald-400'
                    : 'text-[#0A2240] dark:text-slate-100'
              }`}
            >
              {summary.hasFailureHistory ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : isHonorEligible ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : null}
              <span>{summary.latinHonorStanding}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#475569] dark:text-slate-400">Quality Points Earned</span>
            <span className="font-mono font-medium text-[#0A2240] dark:text-slate-100 tabular-nums">
              {summary.totalQualityPoints.toFixed(1)}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#475569] dark:text-slate-400">Remaining QPI Units</span>
            <span className="font-mono font-medium text-[#0A2240] dark:text-slate-100 tabular-nums">
              {formatUnits(summary.remainingQpiUnits)}
            </span>
          </div>
        </div>

        {summary.hasFailureHistory && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 dark:bg-rose-950/40 border border-[#DC2626]/20 dark:border-rose-500/30 text-xs text-[#DC2626] dark:text-rose-300 leading-relaxed">
            An F or FD grade is currently recorded in {roadmap.programCode}. Under AdDU handbook rules, any F or FD disqualifies Latin Honors eligibility.
          </div>
        )}
      </div>

      {/* Term Honors Summary */}
      <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#131D33] p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#0A2240] dark:text-slate-100">Semestral Honors</h3>
          <button
            type="button"
            onClick={onOpenHonorsView}
            className="px-2 py-1 -mr-2 rounded-md text-xs font-medium text-[#003380] dark:text-blue-400 hover:text-[#0A2240] dark:hover:text-blue-300 hover:bg-slate-200/75 dark:hover:bg-slate-800 transition-colors"
          >
            Target QPI Planner
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 items-stretch">
          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-3.5 min-h-[92px] flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-400">
              <Award className="w-3.5 h-3.5 text-[#0A2240] dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span className="truncate">President&apos;s List</span>
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-[#0A2240] dark:text-slate-100 tabular-nums">
              {summary.presidentsListCount}
            </div>
            <div className="text-[11px] text-[#475569] dark:text-slate-400 tabular-nums">
              3.70–4.00 · ≥15u
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-800 rounded-lg p-3.5 min-h-[92px] flex flex-col justify-between">
            <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-slate-400">
              <Award className="w-3.5 h-3.5 text-[#003380] dark:text-blue-400 shrink-0" aria-hidden="true" />
              <span className="truncate">Dean&apos;s List</span>
            </div>
            <div className="mt-1 font-mono text-xl font-semibold text-[#0A2240] dark:text-slate-100 tabular-nums">
              {summary.deansListCount}
            </div>
            <div className="text-[11px] text-[#475569] dark:text-slate-400 tabular-nums">
              3.40–3.69 · ≥15u
            </div>
          </div>
        </div>
      </div>

      {/* Share & Backup Actions */}
      <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-2.5">
        <h3 className="text-xs font-semibold text-[#475569] dark:text-slate-400 mb-3">
          Share &amp; Portability
        </h3>
        <button
          type="button"
          onClick={onOpenShareModal}
          className="w-full px-3.5 py-2.5 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 transition-colors flex items-center justify-center gap-2"
        >
          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Copy Shareable Snapshot Link</span>
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onExportJson}
            className="px-3 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400" aria-hidden="true" />
            <span>Export JSON</span>
          </button>

          <button
            type="button"
            onClick={onTriggerImportJson}
            className="px-3 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-white dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors flex items-center justify-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5 text-[#475569] dark:text-slate-400" aria-hidden="true" />
            <span>Import JSON</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
