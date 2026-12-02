import { useState, type RefObject } from 'react';
import { Plus } from 'lucide-react';
import { createClientId } from '../../lib/qpiEngine';
import type { BacklogPriority, DeliverableItem } from '../../types/suite';

interface BacklogFormProps {
  classOptions: { code: string; title: string }[];
  targetType: string;
  customClassCode: string;
  titleInputRef: RefObject<HTMLInputElement | null>;
  onTargetTypeChange: (value: string) => void;
  onCustomClassCodeChange: (value: string) => void;
  onAddDeliverable: (item: DeliverableItem) => void;
}

export function BacklogForm({
  classOptions,
  targetType,
  customClassCode,
  titleInputRef,
  onTargetTypeChange,
  onCustomClassCodeChange,
  onAddDeliverable,
}: BacklogFormProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<BacklogPriority>('Normal');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [showNoteField, setShowNoteField] = useState(false);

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

  return (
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
                onChange={(e) => onCustomClassCodeChange(e.target.value)}
                placeholder="e.g. CS 2136"
                className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
              />
              <button
                type="button"
                onClick={() => {
                  onTargetTypeChange('MISC');
                  onCustomClassCodeChange('');
                }}
                className="px-2.5 py-2 text-xs font-medium text-[#475569] dark:text-slate-300 bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:text-[#0A2240] shrink-0"
              >
                List
              </button>
            </div>
          ) : (
            <select
              value={targetType}
              onChange={(e) => onTargetTypeChange(e.target.value)}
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
  );
}
