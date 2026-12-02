import { Minus, Plus } from 'lucide-react';

interface AttendanceCounterControlProps {
  label: string;
  subLabel?: string;
  value: number;
  decrementAriaLabel: string;
  incrementAriaLabel: string;
  onAdjust: (delta: number) => void;
}

export function AttendanceCounterControl({
  label,
  subLabel,
  value,
  decrementAriaLabel,
  incrementAriaLabel,
  onAdjust,
}: AttendanceCounterControlProps) {
  return (
    <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700/80">
      <div className="min-w-0">
        <div className="text-[10px] font-medium uppercase tracking-wider text-[#475569] dark:text-slate-400 whitespace-nowrap">
          {label} {subLabel && <span className="font-mono">{subLabel}</span>}
        </div>
        <div className="font-mono text-sm font-bold text-[#0A2240] dark:text-slate-100 tabular-nums">
          {value}
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onAdjust(-1)}
          disabled={value <= 0}
          aria-label={decrementAriaLabel}
          className="w-7 h-7 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0A2240] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 inline-flex items-center justify-center"
        >
          <Minus className="w-3 h-3" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => onAdjust(1)}
          aria-label={incrementAriaLabel}
          className="w-7 h-7 rounded-md bg-[#0A2240] dark:bg-blue-600 text-white hover:bg-[#003380] dark:hover:bg-blue-500 inline-flex items-center justify-center"
        >
          <Plus className="w-3 h-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
