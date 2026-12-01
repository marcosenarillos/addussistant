import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Minus,
  OctagonAlert,
  Plus,
  Trash2,
} from 'lucide-react';
import { createClientId } from '../lib/qpiEngine';
import {
  calculateAttendanceStatus,
  isThreeAbsenceCourse,
  PRESCRIBED_MEETINGS_BY_PATTERN,
} from '../lib/suiteEngine';
import type { RoadmapState } from '../types/qpi';
import type {
  AttendanceCourse,
  MeetingPattern,
  ScheduleItem,
} from '../types/suite';

interface CutTrackerViewProps {
  roadmap: RoadmapState;
  scheduleItems: ScheduleItem[];
  attendanceCourses: AttendanceCourse[];
  onAddAttendanceCourse: (course: AttendanceCourse) => void;
  onAdjustAbsences: (id: string, delta: number) => void;
  onAdjustLates: (id: string, delta: number) => void;
  onDeleteAttendanceCourse: (id: string) => void;
  onBulkImportAttendance: (courses: AttendanceCourse[], label: string) => void;
}

export function CutTrackerView({
  roadmap,
  scheduleItems,
  attendanceCourses,
  onAddAttendanceCourse,
  onAdjustAbsences,
  onAdjustLates,
  onDeleteAttendanceCourse,
  onBulkImportAttendance,
}: CutTrackerViewProps) {
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [pattern, setPattern] = useState<MeetingPattern>('MWF');
  const [allowableAbsences, setAllowableAbsences] = useState<number>(7);
  const [notes, setNotes] = useState('');

  const stats = useMemo(() => {
    let safe = 0;
    let caution = 0;
    let fdRisk = 0;
    for (const c of attendanceCourses) {
      const s = calculateAttendanceStatus(c);
      if (s.status === 'Safe') safe++;
      else if (s.status === 'Caution') caution++;
      else fdRisk++;
    }
    return { total: attendanceCourses.length, safe, caution, fdRisk };
  }, [attendanceCourses]);

  const handleCodeOrTitleChange = (nextCode: string, nextTitle: string) => {
    setCourseCode(nextCode);
    setCourseTitle(nextTitle);
    if (pattern !== 'CUSTOM') {
      if (isThreeAbsenceCourse(nextCode, nextTitle)) {
        setPattern('WEEKLY');
        setAllowableAbsences(3);
      } else if (pattern === 'WEEKLY') {
        setPattern('MWF');
        setAllowableAbsences(7);
      }
    }
  };

  const handlePatternChange = (next: MeetingPattern) => {
    setPattern(next);
    if (next !== 'CUSTOM') {
      setAllowableAbsences(PRESCRIBED_MEETINGS_BY_PATTERN[next].defaultAllowable);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = courseCode.trim().toUpperCase();
    if (!cleanCode) return;

    const clampedAllowable = Math.max(1, Math.min(24, Math.round(allowableAbsences) || 7));
    const totalMeetings =
      pattern === 'CUSTOM'
        ? clampedAllowable * 5
        : PRESCRIBED_MEETINGS_BY_PATTERN[pattern].defaultTotal;

    onAddAttendanceCourse({
      id: createClientId('att'),
      courseCode: cleanCode.slice(0, 32),
      courseTitle: courseTitle.trim().slice(0, 140),
      pattern,
      totalMeetings,
      absences: 0,
      lates: 0,
      notes: notes.trim().slice(0, 160),
    });

    setCourseCode('');
    setCourseTitle('');
    setPattern('MWF');
    setAllowableAbsences(7);
    setNotes('');
  };

  const handleImportFromSchedule = () => {
    const existing = new Set(
      attendanceCourses.map((c) => c.courseCode.trim().toUpperCase()),
    );
    const sourceList: { code: string; title: string; pattern: MeetingPattern }[] =
      scheduleItems.length > 0
        ? scheduleItems.map((s) => ({
            code: s.courseCode,
            title: s.courseTitle,
            pattern: isThreeAbsenceCourse(s.courseCode, s.courseTitle)
              ? 'WEEKLY'
              : s.days.length === 2
                ? 'TTH'
                : 'MWF',
          }))
        : (
            roadmap.semesters.find((s) => s.courses.some((c) => !c.grade)) ??
            roadmap.semesters[0]
          )?.courses.map((c) => ({
            code: c.code,
            title: c.title,
            pattern: isThreeAbsenceCourse(c.code, c.title)
              ? ('WEEKLY' as MeetingPattern)
              : ('MWF' as MeetingPattern),
          })) ?? [];

    const toAdd: AttendanceCourse[] = [];
    for (const item of sourceList) {
      const norm = item.code.trim().toUpperCase();
      if (!norm || existing.has(norm)) continue;
      existing.add(norm);
      toAdd.push({
        id: createClientId('att'),
        courseCode: norm.slice(0, 32),
        courseTitle: item.title.trim().slice(0, 140),
        pattern: item.pattern,
        totalMeetings: PRESCRIBED_MEETINGS_BY_PATTERN[item.pattern].defaultTotal,
        absences: 0,
        lates: 0,
        notes: '',
      });
    }

    if (toAdd.length > 0) {
      onBulkImportAttendance(
        toAdd,
        scheduleItems.length > 0 ? 'Class Schedule' : 'Active Roadmap Term',
      );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E8F0] dark:border-slate-800 pb-6">
        <div>
          <p className="text-xs font-medium text-[#475569] dark:text-slate-400">
            AdDU Attendance Policy · 7 Allowable Absences (3 for ASF &amp; PATHFIT)
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            Tardiness &amp; Absence Tracker
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
            Track absences and lates per class (3 lates = 1 absence) against AdDU&apos;s limit before incurring an FD (Failure Debarred, 0.0 QPI weight).
          </p>
        </div>

        <button
          type="button"
          onClick={handleImportFromSchedule}
          className="px-4 py-2 text-xs font-medium text-[#0A2240] dark:text-slate-200 bg-[#F8FAFC] dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg hover:border-[#0A2240]/40 dark:hover:border-slate-500 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
        >
          <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>
            {scheduleItems.length > 0
              ? 'Sync Courses from Schedule'
              : 'Import Active Term Courses'}
          </span>
        </button>
      </div>

      {/* KPI Row (equal-height cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[88px] flex flex-col justify-between">
          <span className="text-xs text-[#475569] dark:text-slate-400">Tracked Courses</span>
          <span className="font-mono text-2xl font-bold text-[#0A2240] dark:text-slate-100 tabular-nums">
            {stats.total}
          </span>
        </div>
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[88px] flex flex-col justify-between">
          <span className="text-xs text-[#059669] dark:text-emerald-400 font-medium">
            Safe Standing
          </span>
          <span className="font-mono text-2xl font-bold text-[#059669] dark:text-emerald-400 tabular-nums">
            {stats.safe}
          </span>
        </div>
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[88px] flex flex-col justify-between">
          <span className="text-xs text-[#D97706] dark:text-amber-400 font-medium">
            Near Absence Limit
          </span>
          <span className="font-mono text-2xl font-bold text-[#D97706] dark:text-amber-400 tabular-nums">
            {stats.caution}
          </span>
        </div>
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[88px] flex flex-col justify-between">
          <span className="text-xs text-[#DC2626] dark:text-rose-400 font-medium">
            FD Risk (Over Limit)
          </span>
          <span className="font-mono text-2xl font-bold text-[#DC2626] dark:text-rose-400 tabular-nums">
            {stats.fdRisk}
          </span>
        </div>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleSubmit}
        className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-[#F8FAFC] dark:bg-[#131D33] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-2">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            Course Code
          </label>
          <input
            type="text"
            required
            value={courseCode}
            onChange={(e) => handleCodeOrTitleChange(e.target.value, courseTitle)}
            placeholder="e.g. CS 2136"
            className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            Course Title
          </label>
          <input
            type="text"
            value={courseTitle}
            onChange={(e) => handleCodeOrTitleChange(courseCode, e.target.value)}
            placeholder="Optional description"
            className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            Class Type
          </label>
          <select
            value={pattern}
            onChange={(e) => handlePatternChange(e.target.value as MeetingPattern)}
            className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
          >
            {Object.entries(PRESCRIBED_MEETINGS_BY_PATTERN).map(([key, info]) => (
              <option key={key} value={key}>
                {info.label}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            Allowable Absences
          </label>
          <input
            type="number"
            min={1}
            max={24}
            value={allowableAbsences}
            onChange={(e) => {
              const nextVal = Number(e.target.value);
              setPattern('CUSTOM');
              setAllowableAbsences(nextVal);
            }}
            className="w-full px-3 py-2 text-xs font-mono bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
          />
        </div>
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={!courseCode.trim()}
            className="w-full py-2 text-xs font-medium text-white bg-[#0A2240] dark:bg-blue-600 rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 disabled:opacity-40 transition-colors inline-flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Course</span>
          </button>
        </div>
      </form>

      {/* Course Cards */}
      {attendanceCourses.length === 0 ? (
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl p-12 text-center bg-white dark:bg-slate-900 space-y-2">
          <p className="text-sm font-medium text-[#0A2240] dark:text-slate-100">
            No classes tracked for tardiness or absences yet.
          </p>
          <p className="text-xs text-[#475569] dark:text-slate-400 max-w-md mx-auto">
            Click &ldquo;Import Active Term Courses&rdquo; above or add a class manually. Regular classes allow 7 absences; ASF and PATHFIT allow 3. Every 3 lates count as 1 absence.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch">
          {attendanceCourses.map((course) => {
            const status = calculateAttendanceStatus(course);
            const barWidth = Math.min(100, status.usedPercent);

            return (
              <div
                key={course.id}
                className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-sm font-bold text-[#0A2240] dark:text-slate-100">
                        {course.courseCode}
                      </div>
                      <div className="text-xs text-[#475569] dark:text-slate-400 truncate mt-0.5">
                        {course.courseTitle || PRESCRIBED_MEETINGS_BY_PATTERN[course.pattern].label}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteAttendanceCourse(course.id)}
                      aria-label={`Remove ${course.courseCode}`}
                      className="p-1 text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 transition-colors shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  {/* Dual-coded Status */}
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold whitespace-nowrap ${
                        status.status === 'FD Risk'
                          ? 'text-[#DC2626] dark:text-rose-400'
                          : status.status === 'Caution'
                            ? 'text-[#D97706] dark:text-amber-400'
                            : 'text-[#059669] dark:text-emerald-400'
                      }`}
                    >
                      {status.status === 'FD Risk' ? (
                        <OctagonAlert className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : status.status === 'Caution' ? (
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{status.status}</span>
                    </span>

                    <span className="font-mono text-[#475569] dark:text-slate-400 tabular-nums text-right">
                      {status.effectiveAbsences} / {status.maxAllowableAbsences} allowable
                    </span>
                  </div>

                  {/* Progress Meter */}
                  <div className="h-2 w-full bg-[#F8FAFC] dark:bg-slate-800 border border-[#E2E8F0] dark:border-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-200 ${
                        status.status === 'FD Risk'
                          ? 'bg-[#DC2626] dark:bg-rose-500'
                          : status.status === 'Caution'
                            ? 'bg-[#D97706] dark:bg-amber-500'
                            : 'bg-[#059669] dark:bg-emerald-500'
                      }`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>

                  {/* Breakdown & Remaining Summary */}
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                    <span>
                      {status.status === 'FD Risk' ? (
                        <span className="text-[#DC2626] dark:text-rose-400 font-medium">
                          Over limit by {status.effectiveAbsences - status.maxAllowableAbsences}{' '}
                          {status.effectiveAbsences - status.maxAllowableAbsences === 1
                            ? 'absence'
                            : 'absences'}
                        </span>
                      ) : (
                        <span>
                          <strong className="font-mono text-[#0A2240] dark:text-slate-100">
                            {status.remainingAbsences}
                          </strong>{' '}
                          allowable {status.remainingAbsences === 1 ? 'absence' : 'absences'} left
                        </span>
                      )}
                    </span>

                    {status.convertedAbsences > 0 && (
                      <span className="text-[11px] font-mono text-[#475569] dark:text-slate-400">
                        +{status.convertedAbsences} from lates
                      </span>
                    )}
                  </div>
                </div>

                {/* Absences & Lates Controls */}
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 grid grid-cols-2 gap-2.5">
                  <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700/80">
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium uppercase tracking-wider text-[#475569] dark:text-slate-400">
                        Absences
                      </div>
                      <div className="font-mono text-sm font-bold text-[#0A2240] dark:text-slate-100 tabular-nums">
                        {status.directAbsences}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAdjustAbsences(course.id, -1)}
                        disabled={status.directAbsences <= 0}
                        aria-label={`Remove absence from ${course.courseCode}`}
                        className="w-7 h-7 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0A2240] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 inline-flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjustAbsences(course.id, 1)}
                        aria-label={`Log absence for ${course.courseCode}`}
                        className="w-7 h-7 rounded-md bg-[#0A2240] dark:bg-blue-600 text-white hover:bg-[#003380] dark:hover:bg-blue-500 inline-flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-lg bg-[#F8FAFC] dark:bg-slate-800/70 border border-[#E2E8F0] dark:border-slate-700/80">
                    <div className="min-w-0">
                      <div className="text-[10px] font-medium uppercase tracking-wider text-[#475569] dark:text-slate-400 whitespace-nowrap">
                        Lates <span className="font-mono">({status.latesIntoNextAbsence}/3)</span>
                      </div>
                      <div className="font-mono text-sm font-bold text-[#0A2240] dark:text-slate-100 tabular-nums">
                        {status.lates}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAdjustLates(course.id, -1)}
                        disabled={status.lates <= 0}
                        aria-label={`Remove late from ${course.courseCode}`}
                        className="w-7 h-7 rounded-md border border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-900 text-[#0A2240] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 inline-flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onAdjustLates(course.id, 1)}
                        aria-label={`Log late for ${course.courseCode}`}
                        className="w-7 h-7 rounded-md bg-[#0A2240] dark:bg-blue-600 text-white hover:bg-[#003380] dark:hover:bg-blue-500 inline-flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
