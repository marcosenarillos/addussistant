import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  Download,
  MapPin,
  Plus,
  Trash2,
} from 'lucide-react';
import { createClientId } from '../lib/qpiEngine';
import {
  DAY_LABELS,
  DAY_ORDER,
  detectScheduleConflicts,
  formatMinutesTo24h,
  formatMinutesToTime,
  generateScheduleIcs,
  parse24hToMinutes,
  parseJacintoRoomCode,
} from '../lib/suiteEngine';
import type { RoadmapState } from '../types/qpi';
import type { DayCode, ScheduleItem } from '../types/suite';

interface ScheduleBuilderViewProps {
  roadmap: RoadmapState;
  scheduleItems: ScheduleItem[];
  onAddScheduleItem: (item: ScheduleItem) => void;
  onDeleteScheduleItem: (id: string) => void;
  onBulkImportScheduleItems: (items: ScheduleItem[], label: string) => void;
}

const BLOCK_COLORS = [
  'bg-[#EFF6FF] dark:bg-blue-950/60 border-[#93C5FD] dark:border-blue-500/40 text-[#0A2240] dark:text-blue-100',
  'bg-[#ECFDF5] dark:bg-emerald-950/55 border-[#6EE7B7] dark:border-emerald-500/40 text-[#064E3B] dark:text-emerald-100',
  'bg-[#FEFCE8] dark:bg-amber-950/50 border-[#FDE047] dark:border-amber-500/40 text-[#713F12] dark:text-amber-100',
  'bg-[#F5F3FF] dark:bg-violet-950/55 border-[#C4B5FD] dark:border-violet-500/40 text-[#3B0764] dark:text-violet-100',
  'bg-[#FFF1F2] dark:bg-rose-950/50 border-[#FDA4AF] dark:border-rose-500/40 text-[#881337] dark:text-rose-100',
  'bg-[#F0FDFA] dark:bg-teal-950/55 border-[#5EEAD4] dark:border-teal-500/40 text-[#134E4A] dark:text-teal-100',
];

const GRID_START_MIN = 7 * 60; // 7:00 AM
const GRID_END_MIN = 21 * 60; // 9:00 PM
const HOUR_HEIGHT = 44; // px per hour

export function ScheduleBuilderView({
  roadmap,
  scheduleItems,
  onAddScheduleItem,
  onDeleteScheduleItem,
  onBulkImportScheduleItems,
}: ScheduleBuilderViewProps) {
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [section, setSection] = useState('');
  const [room, setRoom] = useState('');
  const [days, setDays] = useState<DayCode[]>(['M', 'W', 'F']);
  const [startStr, setStartStr] = useState('08:30');
  const [endStr, setEndStr] = useState('09:30');
  const [colorIndex, setColorIndex] = useState(0);
  const [importSemId, setImportSemId] = useState<string>(
    () => roadmap.semesters.find((s) => s.courses.some((c) => !c.grade))?.id ?? roadmap.semesters[0]?.id ?? '',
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = courseCode.trim().toUpperCase();
    if (!cleanCode || days.length === 0) return;

    const startMinutes = parse24hToMinutes(startStr, 510);
    const parsedEnd = parse24hToMinutes(endStr, startMinutes + 60);
    const endMinutes = parsedEnd > startMinutes ? parsedEnd : Math.min(22 * 60, startMinutes + 60);

    onAddScheduleItem({
      id: createClientId('sch'),
      courseCode: cleanCode.slice(0, 32),
      courseTitle: courseTitle.trim().slice(0, 140),
      section: section.trim().toUpperCase().slice(0, 24),
      room: room.trim().toUpperCase().slice(0, 24),
      days: [...days].sort((a, b) => DAY_ORDER.indexOf(a) - DAY_ORDER.indexOf(b)),
      startMinutes,
      endMinutes,
      colorIndex,
    });

    setCourseCode('');
    setCourseTitle('');
    setSection('');
    setRoom('');
    setColorIndex((prev) => (prev + 1) % BLOCK_COLORS.length);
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
      const startMinutes = 480 + slotOffset * 90; // 8:00 AM, 9:30 AM, 11:00 AM...
      const endMinutes = startMinutes + (isTTh ? 90 : 60);
      return {
        id: createClientId('sch'),
        courseCode: c.code.trim().toUpperCase().slice(0, 32),
        courseTitle: c.title.trim().slice(0, 140),
        section: 'A',
        room: idx % 3 === 0 ? 'F213' : idx % 3 === 1 ? 'J301' : 'C207',
        days: isTTh ? ['T', 'Th'] : ['M', 'W', 'F'],
        startMinutes,
        endMinutes,
        colorIndex: (scheduleItems.length + idx) % BLOCK_COLORS.length,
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

  const hourMarks = Array.from(
    { length: (GRID_END_MIN - GRID_START_MIN) / 60 + 1 },
    (_, i) => GRID_START_MIN + i * 60,
  );
  const totalGridHeight = ((GRID_END_MIN - GRID_START_MIN) / 60) * HOUR_HEIGHT;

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

      {/* Conflict Alert */}
      {conflicts.length > 0 && (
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
      )}

      {/* Quick Add + Import Row */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-4 border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0A2240] dark:text-slate-100">
              Add Class Block
            </h2>
            <span className="text-[11px] font-mono text-[#475569] dark:text-slate-400 tabular-nums">
              {scheduleItems.length} classes
            </span>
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

          <button
            type="submit"
            disabled={!courseCode.trim() || days.length === 0}
            className="w-full py-2.5 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add to Timetable</span>
          </button>

          {/* Import from Term */}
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

        {/* Weekly Grid */}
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
                        style={{ top: `${idx * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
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
                            style={{ top: `${idx * HOUR_HEIGHT}px`, height: `${HOUR_HEIGHT}px` }}
                            className="absolute inset-x-0 border-t border-[#E2E8F0]/60 dark:border-slate-800/70"
                          />
                        ))}

                        {dayItems.map((item) => {
                          const clampedStart = Math.max(GRID_START_MIN, item.startMinutes);
                          const clampedEnd = Math.min(GRID_END_MIN, item.endMinutes);
                          const topPx = ((clampedStart - GRID_START_MIN) / 60) * HOUR_HEIGHT;
                          const heightPx = Math.max(
                            26,
                            ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT,
                          );
                          const hasConflict = conflictItemIds.has(item.id);
                          const palette =
                            BLOCK_COLORS[item.colorIndex % BLOCK_COLORS.length];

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
                              {heightPx >= 42 && (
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
      </div>
    </div>
  );
}
