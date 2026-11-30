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
  onDeleteAttendanceCourse: (id: string) => void;
  onBulkImportAttendance: (courses: AttendanceCourse[], label: string) => void;
}

export function CutTrackerView({
  roadmap,
  scheduleItems,
  attendanceCourses,
  onAddAttendanceCourse,
  onAdjustAbsences,
  onDeleteAttendanceCourse,
  onBulkImportAttendance,
}: CutTrackerViewProps) {
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [pattern, setPattern] = useState<MeetingPattern>('MWF');
  const [totalMeetings, setTotalMeetings] = useState<number>(54);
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

  const handlePatternChange = (next: MeetingPattern) => {
    setPattern(next);
    if (next !== 'CUSTOM') {
      setTotalMeetings(PRESCRIBED_MEETINGS_BY_PATTERN[next].defaultTotal);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = courseCode.trim().toUpperCase();
    if (!cleanCode) return;

    onAddAttendanceCourse({
      id: createClientId('att'),
      courseCode: cleanCode.slice(0, 32),
      courseTitle: courseTitle.trim().slice(0, 140),
      pattern,
      totalMeetings: Math.max(1, Math.min(120, Math.round(totalMeetings) || 54)),
      absences: 0,
      notes: notes.trim().slice(0, 160),
    });

    setCourseCode('');
    setCourseTitle('');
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
            pattern:
              s.days.length >= 3 ? 'MWF' : s.days.length === 2 ? 'TTH' : 'WEEKLY',
          }))
        : (
            roadmap.semesters.find((s) => s.courses.some((c) => !c.grade)) ??
            roadmap.semesters[0]
          )?.courses.map((c) => ({
            code: c.code,
            title: c.title,
            pattern: c.units <= 2 ? ('WEEKLY' as MeetingPattern) : ('MWF' as MeetingPattern),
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
            AdDU Student Handbook · 20% Maximum Absence Policy
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[#0A2240] dark:text-slate-100">
            Absence &amp; Cut Tracker (20% Rule)
          </h1>
          <p className="mt-1.5 text-sm text-[#475569] dark:text-slate-400 max-w-2xl">
            Track cuts per class against AdDU&apos;s 20% absence limit before incurring an FD (Failure due to Absences, 0.0 QPI weight).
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
            Near Cut Limit
          </span>
          <span className="font-mono text-2xl font-bold text-[#D97706] dark:text-amber-400 tabular-nums">
            {stats.caution}
          </span>
        </div>
        <div className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 p-4 min-h-[88px] flex flex-col justify-between">
          <span className="text-xs text-[#DC2626] dark:text-rose-400 font-medium">
            FD Risk (&gt;20%)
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
            onChange={(e) => setCourseCode(e.target.value)}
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
            onChange={(e) => setCourseTitle(e.target.value)}
            placeholder="Optional description"
            className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block text-[11px] font-medium text-[#475569] dark:text-slate-400 mb-1">
            Meeting Pattern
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
            Total Meetings
          </label>
          <input
            type="number"
            min={1}
            max={120}
            value={totalMeetings}
            onChange={(e) => {
              setPattern('CUSTOM');
              setTotalMeetings(Number(e.target.value));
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
            No classes tracked for absences yet.
          </p>
          <p className="text-xs text-[#475569] dark:text-slate-400 max-w-md mx-auto">
            Click &ldquo;Import Active Term Courses&rdquo; above or add a class manually to monitor your 20% AdDU cut budget.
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
                  <div className="flex items-center justify-between text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 font-semibold ${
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

                    <span className="font-mono text-[#475569] dark:text-slate-400 tabular-nums">
                      {course.absences} / {status.maxAllowedCuts} max cuts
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
                </div>

                {/* Controls */}
                <div className="pt-3 border-t border-[#E2E8F0] dark:border-slate-800 flex items-center justify-between gap-2">
                  <div className="text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                    {status.status === 'FD Risk' ? (
                      <span className="text-[#DC2626] dark:text-rose-400 font-medium">
                        Exceeded by {course.absences - status.maxAllowedCuts} cut(s)
                      </span>
                    ) : (
                      <span>
                        <strong className="font-mono text-[#0A2240] dark:text-slate-100">
                          {status.remainingCuts}
                        </strong>{' '}
                        cut(s) left · {course.totalMeetings} mtgs
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onAdjustAbsences(course.id, -1)}
                      disabled={course.absences <= 0}
                      aria-label={`Remove cut from ${course.courseCode}`}
                      className="w-8 h-8 rounded-lg border border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800 text-[#0A2240] dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 inline-flex items-center justify-center"
                    >
                      <Minus className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustAbsences(course.id, 1)}
                      aria-label={`Log absence for ${course.courseCode}`}
                      className="h-8 px-3 rounded-lg bg-[#0A2240] dark:bg-blue-600 text-white hover:bg-[#003380] dark:hover:bg-blue-500 text-xs font-medium inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cut</span>
                    </button>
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
