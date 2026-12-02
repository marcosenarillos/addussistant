import { Check, CheckCircle2, Circle, Flag, Trash2 } from 'lucide-react';
import {
  formatDueDateDisplay,
  isMiscCode,
  PRIORITY_BADGE_CLASSES,
} from '../../lib/backlogHelpers';
import type { BacklogPriority, DeliverableItem } from '../../types/suite';

interface BacklogItemRowProps {
  item: DeliverableItem;
  showCourseTag: boolean;
  todayIso: string;
  onToggle: (id: string) => void;
  onCyclePriority: (id: string) => void;
  onDelete: (id: string) => void;
}

export function BacklogItemRow({
  item,
  showCourseTag,
  todayIso,
  onToggle,
  onCyclePriority,
  onDelete,
}: BacklogItemRowProps) {
  const itemPriority: BacklogPriority = item.priority ?? 'Normal';
  const misc = isMiscCode(item.courseCode);
  const isOverdue = Boolean(item.dueDate && !item.completed && item.dueDate < todayIso);
  const formattedDueDate = item.dueDate ? formatDueDateDisplay(item.dueDate) : '';

  return (
    <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F8FAFC]/60 dark:hover:bg-slate-800/40 transition-colors">
      <div className="flex items-start gap-3 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => onToggle(item.id)}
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
          className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-md border transition-colors ${PRIORITY_BADGE_CLASSES[itemPriority]}`}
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
          {item.completed && <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />}
          <span>{item.completed ? 'Done' : 'Pending'}</span>
        </span>

        <button
          type="button"
          onClick={() => onDelete(item.id)}
          aria-label={`Delete ${item.title}`}
          className="p-1.5 text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
