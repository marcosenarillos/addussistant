import type { BacklogPriority, DeliverableItem } from '../types/suite';

const PRIORITY_RANK: Record<BacklogPriority, number> = {
  High: 0,
  Normal: 1,
  Low: 2,
};

export const PRIORITY_BADGE_CLASSES: Record<BacklogPriority, string> = {
  High: 'border-[#DC2626]/30 dark:border-rose-500/40 text-[#DC2626] dark:text-rose-400 bg-[#DC2626]/5 dark:bg-rose-500/10',
  Normal:
    'border-[#E2E8F0] dark:border-slate-700 text-[#475569] dark:text-slate-300 bg-white dark:bg-slate-800/60 hover:border-[#0A2240]/30',
  Low: 'border-[#E2E8F0] dark:border-slate-700 text-[#64748B] dark:text-slate-500 bg-[#F8FAFC] dark:bg-slate-800/60',
};

export function isMiscCode(code: string): boolean {
  const norm = code.trim().toUpperCase();
  return !norm || norm === 'MISC' || norm === 'GENERAL';
}

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDueDateDisplay(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;
  return `${match[2]}/${match[3]}/${match[1]}`;
}

export function sortBacklogs(list: DeliverableItem[]): DeliverableItem[] {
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
}
