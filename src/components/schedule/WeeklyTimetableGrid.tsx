import { Trash2 } from 'lucide-react';
import {
  DAY_LABELS,
  DAY_ORDER,
  formatMinutesTo24h,
  formatMinutesToTime,
} from '../../lib/suiteEngine';
import type { ScheduleItem } from '../../types/suite';

export const SCHEDULE_BLOCK_COLORS = [
  'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#93C5FD] dark:border-blue-500/40 text-[#0A2240] dark:text-blue-100',
  'bg-[#ECFDF5] dark:bg-emerald-950/55 border-[#6EE7B7] dark:border-emerald-500/40 text-[#064E3B] dark:text-emerald-100',
  'bg-[#FEFCE8] dark:bg-amber-950/50 border-[#FDE047] dark:border-amber-500/40 text-[#713F12] dark:text-amber-100',
  'bg-[#F5F3FF] dark:bg-violet-950/55 border-[#C4B5FD] dark:border-violet-500/40 text-[#3B0764] dark:text-violet-100',
  'bg-[#FFF1F2] dark:bg-rose-950/50 border-[#FDA4AF] dark:border-rose-500/40 text-[#881337] dark:text-rose-100',
  'bg-[#F0FDFA] dark:bg-teal-950/55 border-[#5EEAD4] dark:border-teal-500/40 text-[#134E4A] dark:text-teal-100',
];

const GRID_START_MIN = 7 * 60;
const GRID_END_MIN = 21 * 60;
const HOUR_HEIGHT_PX = 44;
const MINUTES_PER_HOUR = 60;
const MIN_BLOCK_HEIGHT_PX = 26;
const HIDE_META_HEIGHT_THRESHOLD_PX = 42;

interface WeeklyTimetableGridProps {
  scheduleItems: ScheduleItem[];
  conflictItemIds: Set<string>;
  onDeleteScheduleItem: (id: string) => void;
}

export function WeeklyTimetableGrid({
  scheduleItems,
  conflictItemIds,
  onDeleteScheduleItem,
}: WeeklyTimetableGridProps) {
  const hourMarks = Array.from(
    { length: (GRID_END_MIN - GRID_START_MIN) / MINUTES_PER_HOUR + 1 },
    (_, i) => GRID_START_MIN + i * MINUTES_PER_HOUR,
  );
  const totalGridHeight = ((GRID_END_MIN - GRID_START_MIN) / MINUTES_PER_HOUR) * HOUR_HEIGHT_PX;

  return (
    <div className="xl:col-span-8 space-y-4">
      <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[640px]">
            {/* Day Header */}
            <div className="grid grid-cols-[68px_repeat(6,1fr)] border-b border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC] dark:bg-[#131D33]">
              <div className="px-2 py-2.5 text-[11px] font-medium text-[#475569] dark:text-slate-400 text-center">
                Time
              </div>
              {DAY_ORDER.map((day) => (
                <div
                  key={day}
                  className="px-2 py-2.5 text-xs font-semibold text-[#0A2240] dark:text-slate-100 text-center border-l border-[#E2E8F0] dark:border-slate-800"
                >
                  {DAY_LABELS[day]}
                </div>
              ))}
            </div>

            {/* Grid Body */}
            <div
              className="relative grid grid-cols-[68px_repeat(6,1fr)]"
              style={{ height: `${totalGridHeight}px` }}
            >
              {/* Time Axis */}
              <div className="relative bg-[#F8FAFC]/50 dark:bg-slate-900">
                {hourMarks.slice(0, -1).map((min, idx) => (
                  <div
                    key={min}
                    style={{ top: `${idx * HOUR_HEIGHT_PX}px`, height: `${HOUR_HEIGHT_PX}px` }}
                    className="absolute inset-x-0 px-1.5 pt-1 text-[10px] font-mono text-[#475569] dark:text-slate-400 text-right border-t border-[#E2E8F0]/60 dark:border-slate-800/80 tabular-nums"
                  >
                    {formatMinutesToTime(min)}
                  </div>
                ))}
              </div>

              {/* Day Columns */}
              {DAY_ORDER.map((day) => {
                const dayItems = scheduleItems.filter((item) => item.days.includes(day));
                return (
                  <div
                    key={day}
                    className="relative border-l border-[#E2E8F0] dark:border-slate-800"
                  >
                    {hourMarks.slice(0, -1).map((min, idx) => (
                      <div
                        key={min}
                        style={{ top: `${idx * HOUR_HEIGHT_PX}px`, height: `${HOUR_HEIGHT_PX}px` }}
                        className="absolute inset-x-0 border-t border-[#E2E8F0]/60 dark:border-slate-800/70"
                      />
                    ))}

                    {dayItems.map((item) => {
                      const clampedStart = Math.max(GRID_START_MIN, item.startMinutes);
                      const clampedEnd = Math.min(GRID_END_MIN, item.endMinutes);
                      const topPx =
                        ((clampedStart - GRID_START_MIN) / MINUTES_PER_HOUR) * HOUR_HEIGHT_PX;
                      const heightPx = Math.max(
                        MIN_BLOCK_HEIGHT_PX,
                        ((clampedEnd - clampedStart) / MINUTES_PER_HOUR) * HOUR_HEIGHT_PX,
                      );
                      const hasConflict = conflictItemIds.has(item.id);
                      const palette =
                        SCHEDULE_BLOCK_COLORS[item.colorIndex % SCHEDULE_BLOCK_COLORS.length];

                      return (
                        <div
                          key={`${day}-${item.id}`}
                          style={{ top: `${topPx + 1}px`, height: `${heightPx - 2}px` }}
                          className={`absolute inset-x-1 rounded-lg border px-2 py-1 overflow-hidden flex flex-col justify-between group ${
                            hasConflict
                              ? 'bg-red-50 dark:bg-rose-950/80 border-[#DC2626] dark:border-rose-400 text-[#DC2626] dark:text-rose-100 ring-1 ring-[#DC2626]/30'
                              : palette
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1">
                            <span className="font-mono text-[11px] font-bold leading-tight truncate">
                              {item.courseCode}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteScheduleItem(item.id)}
                              aria-label={`Remove ${item.courseCode}`}
                              className="opacity-0 group-hover:opacity-100 focus:opacity-100 text-current hover:text-[#DC2626] dark:hover:text-rose-300 transition-opacity shrink-0"
                            >
                              <Trash2 className="w-3 h-3" aria-hidden="true" />
                            </button>
                          </div>
                          {heightPx >= HIDE_META_HEIGHT_THRESHOLD_PX && (
                            <div className="text-[10px] leading-tight opacity-85 truncate">
                              {[item.room, item.section].filter(Boolean).join(' · ') ||
                                `${formatMinutesTo24h(item.startMinutes)}–${formatMinutesTo24h(item.endMinutes)}`}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Class List Summary */}
      {scheduleItems.length > 0 && (
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 divide-y divide-[#E2E8F0]/70 dark:divide-slate-800">
          {scheduleItems.map((item) => {
            const hasConflict = conflictItemIds.has(item.id);
            return (
              <div
                key={item.id}
                className="px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono font-semibold text-[#0A2240] dark:text-slate-100">
                    {item.courseCode}
                  </span>
                  {item.section && (
                    <span className="font-mono text-[#475569] dark:text-slate-400">
                      Sec {item.section}
                    </span>
                  )}
                  {item.courseTitle && (
                    <span className="text-[#475569] dark:text-slate-400 truncate max-w-[240px]">
                      {item.courseTitle}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono text-[#0A2240] dark:text-slate-200 tabular-nums">
                    {item.days.join('')} · {formatMinutesToTime(item.startMinutes)}–
                    {formatMinutesToTime(item.endMinutes)}
                  </span>
                  {item.room && (
                    <span className="font-mono text-[#475569] dark:text-slate-400">
                      {item.room}
                    </span>
                  )}
                  {hasConflict && (
                    <span className="text-[#DC2626] dark:text-rose-400 font-semibold">
                      Overlap
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onDeleteScheduleItem(item.id)}
                    aria-label={`Delete ${item.courseCode}`}
                    className="p-1 text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
