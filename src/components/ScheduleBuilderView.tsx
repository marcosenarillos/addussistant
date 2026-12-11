import { useMemo, useRef, useState } from 'react';
import { CalendarPlus, Check, Download, MapPin, Plus, X } from 'lucide-react';
import { createClientId, findActiveSemester } from '../lib/qpiEngine';
import {
  DAY_LABELS,
  DAY_ORDER,
  detectScheduleConflicts,
  formatMinutesTo24h,
  generateScheduleIcs,
  parse24hToMinutes,
  parseJacintoRoomCode,
} from '../lib/suiteEngine';
import type { RoadmapState } from '../types/qpi';
import type { DayCode, ScheduleItem } from '../types/suite';
import { ScheduleConflictBanner } from './schedule/ScheduleConflictBanner';
import {
  SCHEDULE_BLOCK_COLORS,
  WeeklyTimetableGrid,
} from './schedule/WeeklyTimetableGrid';

interface ScheduleBuilderViewProps {
  roadmap: RoadmapState;
  scheduleItems: ScheduleItem[];
  onAddScheduleItem: (item: ScheduleItem) => void;
  onUpdateScheduleItem: (item: ScheduleItem) => void;
  onDeleteScheduleItem: (id: string) => void;
  onBulkImportScheduleItems: (items: ScheduleItem[], label: string) => void;
}

const DEFAULT_FALLBACK_START_MINUTES = 510; // 8:30 AM
const DEFAULT_DURATION_MINUTES = 60;
const LATEST_FALLBACK_END_MINUTES = 22 * 60;
const IMPORT_BASE_START_MINUTES = 480; // 8:00 AM
const IMPORT_SLOT_STEP_MINUTES = 90;
const SAMPLE_IMPORT_ROOMS = ['F213', 'J301', 'C207'] as const;

export function ScheduleBuilderView({
  roadmap,
  scheduleItems,
  onAddScheduleItem,
  onUpdateScheduleItem,
  onDeleteScheduleItem,
  onBulkImportScheduleItems,
}: ScheduleBuilderViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [professor, setProfessor] = useState('');
  const [section, setSection] = useState('');
  const [room, setRoom] = useState('');
  const [days, setDays] = useState<DayCode[]>(['M', 'W', 'F']);
  const [startStr, setStartStr] = useState('08:30');
  const [endStr, setEndStr] = useState('09:30');
  const [colorIndex, setColorIndex] = useState(0);
  const [importSemId, setImportSemId] = useState<string>(
    () => findActiveSemester(roadmap)?.id ?? '',
  );
  const formRef = useRef<HTMLFormElement>(null);

  const editingItem = useMemo(
    () => (editingId ? scheduleItems.find((item) => item.id === editingId) ?? null : null),
    [scheduleItems, editingId],
  );

  const conflicts = useMemo(
    () => detectScheduleConflicts(scheduleItems),
    [scheduleItems],
  );

  const conflictItemIds = useMemo(() => {
    const ids = new Set<string>();
    for (const c of conflicts) {
      ids.add(c.itemA.id);
      ids.add(c.itemB.id);
    }
    return ids;
  }, [conflicts]);

  const parsedRoom = useMemo(() => parseJacintoRoomCode(room), [room]);

  const roadmapCourseSuggestions = useMemo(() => {
    const seen = new Set<string>();
    const list: { code: string; title: string }[] = [];
    for (const sem of roadmap.semesters) {
      for (const c of sem.courses) {
        const key = c.code.trim().toUpperCase();
        if (key && !seen.has(key)) {
          seen.add(key);
          list.push({ code: c.code.trim(), title: c.title.trim() });
        }
      }
    }
    return list;
  }, [roadmap.semesters]);

  const handleSelectSuggestedCourse = (val: string) => {
    setCourseCode(val);
    const match = roadmapCourseSuggestions.find(
      (s) => s.code.toUpperCase() === val.trim().toUpperCase(),
    );
    if (match && !courseTitle.trim()) {
      setCourseTitle(match.title);
    }
  };

  const toggleDay = (day: DayCode) => {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );
  };

  const resetForm = () => {
    setEditingId(null);
    setCourseCode('');
    setCourseTitle('');
    setProfessor('');
    setSection('');
    setRoom('');
    setDays(['M', 'W', 'F']);
    setStartStr('08:30');
    setEndStr('09:30');
  };

  const handleStartEdit = (item: ScheduleItem) => {
    setEditingId(item.id);
    setCourseCode(item.courseCode);
    setCourseTitle(item.courseTitle);
    setProfessor(item.professor ?? '');
    setSection(item.section);
    setRoom(item.room);
    setDays([...item.days]);
    setStartStr(formatMinutesTo24h(item.startMinutes));
    setEndStr(formatMinutesTo24h(item.endMinutes));
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  const handleDeleteItem = (id: string) => {
    if (editingId === id) {
      resetForm();
    }
    onDeleteScheduleItem(id);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = courseCode.trim().toUpperCase();
    if (!cleanCode || days.length === 0) return;

    const startMinutes = parse24hToMinutes(startStr, DEFAULT_FALLBACK_START_MINUTES);
    const parsedEnd = parse24hToMinutes(endStr, startMinutes + DEFAULT_DURATION_MINUTES);
    const endMinutes =
      parsedEnd > startMinutes
        ? parsedEnd
        : Math.min(LATEST_FALLBACK_END_MINUTES, startMinutes + DEFAULT_DURATION_MINUTES);

    const normalizedDays = [...days].sort(
      (a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b),
    );

    if (editingItem) {
      onUpdateScheduleItem({
        ...editingItem,
        courseCode: cleanCode.slice(0, 32),
        courseTitle: courseTitle.trim().slice(0, 140),
        professor: professor.trim().slice(0, 120),
        section: section.trim().toUpperCase().slice(0, 24),
        room: room.trim().toUpperCase().slice(0, 24),
        days: normalizedDays,
        startMinutes,
        endMinutes,
      });
      resetForm();
      return;
    }

    onAddScheduleItem({
      id: createClientId('sch'),
      courseCode: cleanCode.slice(0, 32),
      courseTitle: courseTitle.trim().slice(0, 140),
      professor: professor.trim().slice(0, 120),
      section: section.trim().toUpperCase().slice(0, 24),
      room: room.trim().toUpperCase().slice(0, 24),
      days: normalizedDays,
      startMinutes,
      endMinutes,
      colorIndex,
    });

    setCourseCode('');
    setCourseTitle('');
    setProfessor('');
    setSection('');
    setRoom('');
    setColorIndex((prev) => (prev + 1) % SCHEDULE_BLOCK_COLORS.length);
  };

  const handleImportTerm = () => {
    const sem = roadmap.semesters.find((s) => s.id === importSemId);
    if (!sem) return;
    const existingCodes = new Set(
      scheduleItems.map((i) => i.courseCode.trim().toUpperCase()),
    );
    const toImport = sem.courses.filter(
      (c) => c.code.trim() && !existingCodes.has(c.code.trim().toUpperCase()),
    );
    if (toImport.length === 0) return;

    const newItems: ScheduleItem[] = toImport.map((c, idx) => {
      const isTTh = idx % 2 === 1;
      const slotOffset = Math.floor(idx / 2);
      const startMinutes = IMPORT_BASE_START_MINUTES + slotOffset * IMPORT_SLOT_STEP_MINUTES;
      const endMinutes = startMinutes + (isTTh ? IMPORT_SLOT_STEP_MINUTES : DEFAULT_DURATION_MINUTES);
      return {
        id: createClientId('sch'),
        courseCode: c.code.trim().toUpperCase().slice(0, 32),
        courseTitle: c.title.trim().slice(0, 140),
        professor: '',
        section: 'A',
        room: SAMPLE_IMPORT_ROOMS[idx % SAMPLE_IMPORT_ROOMS.length],
        days: isTTh ? ['T', 'Th'] : ['M', 'W', 'F'],
        startMinutes,
        endMinutes,
        colorIndex: (scheduleItems.length + idx) % SCHEDULE_BLOCK_COLORS.length,
      };
    });

    onBulkImportScheduleItems(newItems, sem.label);
  };

  const handleDownloadIcs = () => {
    if (scheduleItems.length === 0) return;
    const content = generateScheduleIcs(scheduleItems, roadmap.programCode);
    const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `addussistant-${roadmap.programCode.toLowerCase()}-schedule.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
            Ateneo de Davao University · Jacinto Campus Timetable
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            Class Schedule &amp; Conflict Builder
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
            Plan your MWF/TTh class sections, spot overlapping time slots before enrollment, decode Jacinto rooms, and export to your calendar.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadIcs}
          disabled={scheduleItems.length === 0}
          className="px-4 py-2 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-40 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Export .ics Calendar</span>
        </button>
      </div>

      <ScheduleConflictBanner conflicts={conflicts} />

      {/* Quick Add + Import Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="xl:col-span-4 border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0A2240] dark:text-slate-100">
              {editingItem ? 'Edit Class Block' : 'Add Class Block'}
            </h2>
            {editingItem ? (
              <button
                type="button"
                onClick={resetForm}
                className="text-[11px] font-medium text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-200 inline-flex items-center gap-1"
              >
                <X className="w-3 h-3" aria-hidden="true" />
                <span>Cancel</span>
              </button>
            ) : (
              <span className="text-[11px] font-mono text-[#475569] dark:text-slate-400 tabular-nums">
                {scheduleItems.length} classes
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
                Course Code
              </label>
              <input
                type="text"
                required
                list="roadmap-course-codes"
                value={courseCode}
                onChange={(e) => handleSelectSuggestedCourse(e.target.value)}
                placeholder="e.g. CS 2136"
                className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
              />
              <datalist id="roadmap-course-codes">
                {roadmapCourseSuggestions.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.title}
                  </option>
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
                Class Code
              </label>
              <input
                type="text"
                value={section}
                onChange={(e) => setSection(e.target.value)}
                placeholder="e.g. 16-147"
                className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
              Course Title (optional)
            </label>
            <input
              type="text"
              value={courseTitle}
              onChange={(e) => setCourseTitle(e.target.value)}
              placeholder="e.g. Object-Oriented Programming"
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
              Professor (optional)
            </label>
            <input
              type="text"
              value={professor}
              onChange={(e) => setProfessor(e.target.value)}
              placeholder="e.g. Prof. Reyes"
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
              Room Code
            </label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              placeholder="e.g. F213, J301, R405"
              className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
            />
            {room.trim() && (
              <p className="mt-1 text-[11px] text-[#475569] dark:text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{parsedRoom.hint}</span>
              </p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[11px] font-medium text-[#475569] dark:text-slate-400">
                Meeting Days
              </span>
              <div className="flex items-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setDays(['M', 'W', 'F'])}
                  className="text-[#003380] dark:text-blue-400 hover:underline"
                >
                  MWF
                </button>
                <span className="text-[#475569]/50">·</span>
                <button
                  type="button"
                  onClick={() => setDays(['T', 'Th'])}
                  className="text-[#003380] dark:text-blue-400 hover:underline"
                >
                  TTh
                </button>
                <span className="text-[#475569]/50">·</span>
                <button
                  type="button"
                  onClick={() => setDays(['S'])}
                  className="text-[#003380] dark:text-blue-400 hover:underline"
                >
                  Sat
                </button>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-1.5">
              {DAY_ORDER.map((d) => {
                const selected = days.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDay(d)}
                    title={DAY_LABELS[d]}
                    className={`py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors ${
                      selected
                        ? 'bg-[#0A2240] dark:bg-blue-600 text-white border-[#0A2240] dark:border-blue-600'
                        : 'bg-[#F8FAFC] dark:bg-slate-800 text-[#475569] dark:text-slate-300 border-[#E2E8F0] dark:border-slate-700'
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
                Start Time
              </label>
              <input
                type="time"
                value={startStr}
                onChange={(e) => setStartStr(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
                End Time
              </label>
              <input
                type="time"
                value={endStr}
                onChange={(e) => setEndStr(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
              />
            </div>
          </div>

          {editingItem ? (
            <div className="flex items-center gap-2">
              <button
                type="submit"
                disabled={!courseCode.trim() || days.length === 0}
                className="flex-1 py-2.5 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1.5"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Save Changes</span>
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 text-xs font-medium text-[#475569] dark:text-slate-300 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:text-[#0A2240] dark:hover:text-slate-100 transition-colors"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="submit"
              disabled={!courseCode.trim() || days.length === 0}
              className="w-full py-2.5 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add to Timetable</span>
            </button>
          )}

          {roadmap.semesters.length > 0 && (
            <div className="pt-4 border-t border-[#E2E8F0] dark:border-slate-800 space-y-2">
              <p className="text-[11px] font-medium text-[#475569] dark:text-slate-400">
                Quick Seed from Active Roadmap Term
              </p>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Select term to import"
                  value={importSemId}
                  onChange={(e) => setImportSemId(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100"
                >
                  {roadmap.semesters.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} ({s.courses.length})
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleImportTerm}
                  className="px-3 py-1.5 text-xs font-medium text-[#0A2240] dark:text-slate-100 bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:border-[#0A2240]/40 dark:hover:border-slate-500 inline-flex items-center gap-1.5 shrink-0"
                >
                  <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Import</span>
                </button>
              </div>
            </div>
          )}
        </form>

        <WeeklyTimetableGrid
          scheduleItems={scheduleItems}
          conflictItemIds={conflictItemIds}
          editingItemId={editingId}
          onEditScheduleItem={handleStartEdit}
          onDeleteScheduleItem={handleDeleteItem}
        />
      </div>
    </div>
  );
}
