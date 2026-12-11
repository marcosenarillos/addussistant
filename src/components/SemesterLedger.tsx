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
  ADDU_GRADE_POINTS,
  formatQpi,
  formatUnits,
} from '../lib/qpiEngine';
import type { AdduGrade, CourseEntry, SemesterBlock, SemesterSummary } from '../types/qpi';
import { GradeInput } from './GradeInput';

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
          className="cursor-default flex items-center gap-2.5 text-left px-2 py-1 -mx-2 rounded-lg hover:bg-slate-200/75 dark:hover:bg-slate-800 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#003380] dark:focus-visible:outline-blue-400"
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
                    <th className="py-2.5 px-2 text-center w-20">Units</th>
                    <th className="py-2.5 px-2 text-center w-24">In QPI</th>
                    <th className="py-2.5 px-2 text-center w-[120px]">Grade</th>
                    <th className="hidden lg:table-cell py-2.5 px-2 text-right w-20 whitespace-nowrap">
                      QPI*units
                    </th>
                    {!readOnly && <th className="py-2.5 pl-1 pr-4 sm:pr-5 w-10 text-right" />}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0]/70 dark:divide-slate-800/80">
                  {semester.courses.map((course: CourseEntry) => {
                    const gradePoint = course.grade ? ADDU_GRADE_POINTS[course.grade] : null;
                    return (
                      <tr
                        key={course.id}
                        className="hover:bg-slate-100/90 dark:hover:bg-slate-800/85 transition-colors text-sm"
                      >
                        <td className="py-2.5 pl-4 sm:pl-5 pr-2 font-mono text-xs font-medium text-[#0A2240] dark:text-slate-200 whitespace-nowrap truncate">
                          {course.code}
                        </td>
                        <td className="py-2.5 px-2 text-[#0A2240] dark:text-slate-100 min-w-[180px]">
                          <div className="leading-snug">{course.title}</div>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          {readOnly ? (
                            <span className="inline-flex items-center justify-center w-14 h-7 px-1.5 font-mono text-xs text-[#475569] dark:text-slate-400 tabular-nums">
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
                              className="w-14 h-7 text-center font-mono text-xs text-[#0A2240] dark:text-slate-100 tabular-nums bg-transparent border border-transparent hover:border-[#CBD5E1] dark:hover:border-slate-600 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 focus:border-[#003380] dark:focus:border-blue-500 focus:bg-white dark:focus:bg-slate-800 rounded px-1.5 focus:outline-none transition-colors [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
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
                                ? 'border-[#E2E8F0] dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0A2240] dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 hover:border-[#0A2240]/40 dark:hover:border-slate-500'
                                : 'border-dashed border-[#E2E8F0] dark:border-slate-700 bg-[#F8FAFC] dark:bg-slate-900 text-[#475569] dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 hover:text-[#0A2240] dark:hover:text-slate-200'
                            } disabled:cursor-default`}
                          >
                            {course.includeInQpi ? 'Counted' : 'Excluded'}
                          </button>
                        </td>
                        <td className="py-2.5 px-2 text-center">
                          <GradeInput
                            value={course.grade}
                            courseCode={course.code}
                            readOnly={readOnly}
                            onChange={(nextGrade) =>
                              onUpdateCourseGrade(semester.id, course.id, nextGrade)
                            }
                          />
                        </td>
                        <td
                          className="hidden lg:table-cell py-2.5 px-2 text-right font-mono text-[11px] text-[#475569] dark:text-slate-400 tabular-nums"
                          aria-hidden={gradePoint === null && course.includeInQpi}
                        >
                          {!course.includeInQpi
                            ? '-'
                            : gradePoint !== null
                              ? (gradePoint * course.units).toFixed(1)
                              : ''}
                        </td>
                        {!readOnly && (
                          <td className="py-2.5 pl-1 pr-4 sm:pr-5 text-right">
                            <button
                              type="button"
                              onClick={() => onDeleteCourse(semester.id, course.id)}
                              aria-label={`Remove ${course.code}`}
                              title={`Remove ${course.code}`}
                              className="p-1.5 text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 hover:bg-red-100/80 dark:hover:bg-rose-950/60 rounded-md transition-colors"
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
                    className="px-3 py-1.5 text-xs font-medium text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100 hover:bg-slate-200/75 dark:hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setAddingCourse(true)}
                    className="inline-flex items-center gap-1.5 px-2 py-1 -mx-2 rounded-md text-xs font-medium text-[#003380] dark:text-blue-400 hover:text-[#0A2240] dark:hover:text-blue-300 hover:bg-slate-200/75 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Course or Elective</span>
                  </button>

                  <div className="flex items-center gap-2">
                    {summary.gradedCourseCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onClearSemesterGrades(semester.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs text-[#475569] dark:text-slate-400 hover:text-[#0A2240] dark:hover:text-slate-100 hover:bg-slate-200/75 dark:hover:bg-slate-800 transition-colors"
                      >
                        <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Clear Grades</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteSemester(semester.id)}
                      className="px-2 py-1 -mr-2 rounded-md text-xs text-[#475569] dark:text-slate-400 hover:text-[#DC2626] dark:hover:text-rose-400 hover:bg-red-100/75 dark:hover:bg-rose-950/60 transition-colors"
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
