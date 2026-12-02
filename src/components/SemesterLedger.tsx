import { useState } from 'react';
import {
  AlertTriangle,
  Award,
  ChevronDown,
  ChevronRight,
  Eraser,
  Plus,
  Trash2,
} from 'lucide-react';
import {
  ADDU_GRADE_OPTIONS,
  ADDU_GRADE_POINTS,
  formatQpi,
  formatUnits,
} from '../lib/qpiEngine';
import type { AdduGrade, CourseEntry, SemesterBlock, SemesterSummary } from '../types/qpi';

interface SemesterLedgerProps {
  semester: SemesterBlock;
  summary: SemesterSummary;
  readOnly?: boolean;
  onToggleCollapse: (semesterId: string) => void;
  onUpdateCourseGrade: (semesterId: string, courseId: string, grade: AdduGrade | null) => void;
  onToggleCourseQpi: (semesterId: string, courseId: string) => void;
  onUpdateCourseUnits: (semesterId: string, courseId: string, units: number) => void;
  onDeleteCourse: (semesterId: string, courseId: string) => void;
  onAddCourse: (
    semesterId: string,
    course: { code: string; title: string; units: number; includeInQpi: boolean },
  ) => void;
  onClearSemesterGrades: (semesterId: string) => void;
  onDeleteSemester: (semesterId: string) => void;
}

export function SemesterLedger({
  semester,
  summary,
  readOnly = false,
  onToggleCollapse,
  onUpdateCourseGrade,
  onToggleCourseQpi,
  onUpdateCourseUnits,
  onDeleteCourse,
  onAddCourse,
  onClearSemesterGrades,
  onDeleteSemester,
}: SemesterLedgerProps) {
  const [addingCourse, setAddingCourse] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newUnits, setNewUnits] = useState('3');

  function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const code = newCode.trim();
    const title = newTitle.trim();
    const units = Number.parseFloat(newUnits);
    if (!code && !title) return;
    onAddCourse(semester.id, {
      code: code || 'ELECTIVE',
      title: title || 'Elective Course',
      units: Number.isFinite(units) && units >= 0 ? Math.min(24, units) : 3,
      includeInQpi: !/^(NSTP|ASF)\b/i.test(code),
    });
    setNewCode('');
    setNewTitle('');
    setNewUnits('3');
    setAddingCourse(false);
  }

  const honorBadgeColor =
    summary.honorStanding === "President's List" || summary.honorStanding === "Dean's List"
      ? 'text-[#059669] dark:text-emerald-400'
      : summary.honorStanding === 'Ineligible (F/FD)'
        ? 'text-[#DC2626] dark:text-rose-400'
        : summary.honorStanding === 'Below 15 Units'
          ? 'text-[#D97706] dark:text-amber-400'
          : 'text-[#475569] dark:text-slate-400';

  return (
    <section className="border border-[#E2E8F0] dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 overflow-hidden">
      {/* Semester Header Bar */}
      <div className="px-4 sm:px-5 py-3.5 min-h-[76px] bg-[#F8FAFC] dark:bg-[#131D33] border-b border-[#E2E8F0] dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onToggleCollapse(semester.id)}
          className="cursor-default flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400 rounded"
        >
          {semester.collapsed ? (
            <ChevronRight className="w-4 h-4 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronDown className="w-4 h-4 text-[#475569] dark:text-slate-400 shrink-0" aria-hidden="true" />
          )}
          <div>
            <h2 className="text-sm sm:text-base font-semibold text-[#0A2240] dark:text-slate-100">
              {semester.label}
            </h2>
            <p className="text-xs text-[#475569] dark:text-slate-400 tabular-nums">
              {semester.courses.length} {semester.courses.length === 1 ? 'course' : 'courses'} ·{' '}
              {formatUnits(summary.totalUnits)} total units ·{' '}
              {formatUnits(summary.gradedUnits)} graded
            </p>
          </div>
        </button>

        <div className="flex items-center gap-4 sm:gap-5 ml-auto">
          {summary.honorStanding !== 'Pending' && (
            <div className={`flex items-center gap-1.5 text-xs font-medium ${honorBadgeColor}`}>
              {(summary.honorStanding === "President's List" ||
                summary.honorStanding === "Dean's List") && (
                <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              {(summary.honorStanding === 'Ineligible (F/FD)' ||
                summary.honorStanding === 'Below 15 Units') && (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="whitespace-nowrap">{summary.honorStanding}</span>
            </div>
          )}

          <div aria-hidden="true" className="h-9 w-px bg-[#E2E8F0] dark:bg-slate-700 shrink-0" />

          <div className="text-right min-w-[68px]">
            <div className="text-[11px] font-medium text-[#475569] dark:text-slate-400 leading-none mb-1">
              Term QPI
            </div>
            <div
              className={`font-mono text-2xl sm:text-3xl font-bold tracking-tight leading-none tabular-nums ${
                summary.qpi !== null
                  ? 'text-[#0A2240] dark:text-slate-100'
                  : 'text-[#475569]/60 dark:text-slate-600'
              }`}
            >
              {formatQpi(summary.qpi)}
            </div>
          </div>
        </div>
      </div>

      {!semester.collapsed && (
        <div>
          {semester.courses.length === 0 ? (
            <div className="px-5 py-6 text-center text-sm text-[#475569] dark:text-slate-400">
              No courses in this term yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full lg:table-fixed text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E2E8F0] dark:border-slate-800 text-[11px] font-medium text-[#475569] dark:text-slate-400">
                    <th className="py-2.5 pl-4 sm:pl-5 pr-2 w-28">Code</th>
                    <th className="py-2.5 px-2">Course Title</th>
                    <th className="py-2.5 px-2 text-right w-20">Units</th>
                    <th className="py-2.5 px-2 text-center w-24">In QPI</th>
                    <th className="py-2.5 px-2 text-right w-36 lg:w-40">Grade</th>
                    {!readOnly && <th className="py-2.5 pl-1 pr-4 sm:pr-5 w-10 text-right" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-slate-800/80">
                  {semester.courses.map((course: CourseEntry) => {
                    const gradePoint = course.grade ? ADDU_GRADE_POINTS[course.grade] : null;
                    const isFailure = course.grade === 'F' || course.grade === 'FD';
                    return (
                      <tr
                        key={course.id}
                        className="hover:bg-[#F8FAFC]/70 dark:hover:bg-slate-800/50 transition-colors text-sm"
                      >
                        <td className="py-2.5 pl-4 sm:pl-5 pr-2 font-mono text-xs font-medium text-[#0A2240] dark:text-slate-200 whitespace-nowrap truncate">
                          {course.code}
                        </td>
                        <td className="py-2.5 px-2 text-[#0A2240] dark:text-slate-100 min-w-[180px]">
                          <div className="leading-snug">{course.title}</div>
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          {readOnly ? (
                            <span className="inline-flex items-center justify-end w-14 h-7 font-mono text-xs text-[#475569] dark:text-slate-400 tabular-nums">
                              {formatUnits(course.units)}
                            </span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              max={24}
                              step={0.5}
                              aria-label={`Units for ${course.code}`}
                              value={course.units}
                              onChange={(e) => {
                                const val = Number.parseFloat(e.target.value);
                                onUpdateCourseUnits(
                                  semester.id,
                                  course.id,
                                  Number.isFinite(val) && val >= 0 ? Math.min(24, val) : 0,
                                );
                              }}
                              className="w-14 h-7 text-right font-mono text-xs text-[#0A2240] dark:text-slate-100 tabular-nums bg-transparent border border-transparent hover:border-[#E2E8F0] dark:hover:border-slate-700 focus:border-[#003380] dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 rounded px-1.5 focus:outline-none"
                            />
                          )}
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <button
                            type="button"
                            disabled={readOnly}
                            onClick={() => onToggleCourseQpi(semester.id, course.id)}
                            title={
                              course.includeInQpi
                                ? 'Included in QPI calculation (click to exclude)'
                                : 'Excluded from QPI calculation (click to include)'
                            }
                            className={`w-[74px] h-7 inline-flex items-center justify-center text-[11px] font-medium rounded border transition-colors whitespace-nowrap ${
                              course.includeInQpi
                                ? 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0A2240] dark:text-slate-200 hover:border-[#0A2240]/40 dark:hover:border-slate-500'
                                : 'border-dashed border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-200'
                            } disabled:cursor-default`}
                          >
                            {course.includeInQpi ? 'Counted' : 'Excluded'}
                          </button>
                        </td>
                        <td className="py-2.5 px-2 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <select
                              disabled={readOnly}
                              aria-label={`Grade for ${course.code}`}
                              value={course.grade ?? ''}
                              onChange={(e) => {
                                const val = e.target.value;
                                onUpdateCourseGrade(
                                  semester.id,
                                  course.id,
                                  val ? (val as AdduGrade) : null,
                                );
                              }}
                              className={`w-[98px] h-8 font-mono text-xs font-medium rounded-lg border px-2 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500 transition-colors cursor-pointer disabled:cursor-default ${
                                isFailure
                                  ? 'border-[#DC2626]/40 dark:border-rose-500/50 bg-red-50 dark:bg-rose-950/50 text-[#DC2626] dark:text-rose-300'
                                  : course.grade
                                    ? 'border-[#0A2240]/30 dark:border-blue-500/40 bg-white dark:bg-slate-800 text-[#0A2240] dark:text-slate-100'
                                    : 'border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-800/70 text-[#475569] dark:text-slate-400'
                              }`}
                            >
                              <option value="">—</option>
                              {ADDU_GRADE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label} ({opt.pointsLabel})
                                </option>
                              ))}
                            </select>
                            <span
                              className="hidden lg:inline font-mono text-[11px] text-[#475569] dark:text-slate-400 tabular-nums w-9 text-right"
                              aria-hidden={gradePoint === null || !course.includeInQpi}
                            >
                              {gradePoint !== null && course.includeInQpi
                                ? (gradePoint * course.units).toFixed(1)
                                : ''}
                            </span>
                          </div>
                        </td>
                        {!readOnly && (
                          <td className="py-2.5 pl-1 pr-4 sm:pr-5 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteCourse(semester.id, course.id)}
                              aria-label={`Remove ${course.code}`}
                              title={`Remove ${course.code}`}
                              className="p-1.5 text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 rounded-md transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Term Footer Actions & Inline Course Adder */}
          {!readOnly && (
            <div className="px-4 sm:px-5 py-3 border-t border-[#E2E8F0] dark:border-slate-800 bg-[#F8FAFC]/60 dark:bg-[#131D33]/70">
              {addingCourse ? (
                <form
                  onSubmit={handleAddSubmit}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input
                    type="text"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    placeholder="Code (e.g. CS 4100)"
                    className="w-32 px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 placeholder:text-[#475569]/70 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
                  />
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Course Title"
                    className="flex-1 min-w-[180px] px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 placeholder:text-[#475569]/70 dark:placeholder:text-slate-500 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
                  />
                  <input
                    type="number"
                    min={0}
                    max={24}
                    step={0.5}
                    value={newUnits}
                    onChange={(e) => setNewUnits(e.target.value)}
                    aria-label="New course units"
                    className="w-20 px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-[#E2E8F0] dark:border-slate-700 rounded-lg text-[#0A2240] dark:text-slate-100 focus:outline-none focus:border-[#003380] dark:focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-medium bg-[#0A2240] dark:bg-blue-600 text-white rounded-lg hover:bg-[#003380] dark:hover:bg-blue-500 transition-colors whitespace-nowrap"
                  >
                    Add Course
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddingCourse(false)}
                    className="px-3 py-1.5 text-xs font-medium text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100 transition-colors whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setAddingCourse(true)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#003380] dark:text-blue-400 hover:text-[#0A2240] dark:hover:text-blue-300 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Course or Elective</span>
                  </button>

                  <div className="flex items-center gap-4">
                    {summary.gradedCourseCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onClearSemesterGrades(semester.id)}
                        className="inline-flex items-center gap-1 text-xs text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100 transition-colors"
                      >
                        <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Clear Grades</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteSemester(semester.id)}
                      className="text-xs text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 transition-colors"
                    >
                      Remove Term
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
