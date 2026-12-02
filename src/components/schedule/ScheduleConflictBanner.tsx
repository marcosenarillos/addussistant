import { AlertTriangle } from 'lucide-react';
import { formatMinutesToTime, type ScheduleConflict } from '../../lib/suiteEngine';

interface ScheduleConflictBannerProps {
  conflicts: ScheduleConflict[];
}

export function ScheduleConflictBanner({ conflicts }: ScheduleConflictBannerProps) {
  if (conflicts.length === 0) return null;

  return (
    <div
      role="alert"
      className="p-4 rounded-xl border border-[#DC2626]/30 dark:border-rose-500/40 bg-red-50 dark:bg-rose-950/35 space-y-2"
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-[#DC2626] dark:text-rose-300">
        <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>
          {conflicts.length} Schedule {conflicts.length === 1 ? 'Conflict' : 'Conflicts'} Detected
        </span>
      </div>
      <ul className="space-y-1 text-xs text-[#DC2626] dark:text-rose-200">
        {conflicts.map((c) => (
          <li key={c.id}>
            <span className="font-mono font-semibold">{c.itemA.courseCode}</span> overlaps with{' '}
            <span className="font-mono font-semibold">{c.itemB.courseCode}</span> on{' '}
            <span className="font-semibold">{c.sharedDays.join('/')}</span> (
            {formatMinutesToTime(c.overlapStart)}–{formatMinutesToTime(c.overlapEnd)})
          </li>
        ))}
      </ul>
    </div>
  );
}
