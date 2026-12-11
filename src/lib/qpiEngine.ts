import type {
  AdduGrade,
  CourseEntry,
  LatinHonorStanding,
  ProgramTemplate,
  RoadmapState,
  RoadmapSummary,
  SemesterBlock,
  SemesterHonorStanding,
  SemesterSummary,
  TermCode,
} from '../types/qpi';

const PRESIDENTS_LIST_MIN_QPI = 3.7;
const DEANS_LIST_MIN_QPI = 3.4;
const MIN_HONOR_GRADED_UNITS = 15;
const SUMMA_MIN_QPI = 3.8;
const MAGNA_MIN_QPI = 3.6;
const CUM_LAUDE_MIN_QPI = 3.4;
const MAX_QPI_SCALE = 4.0;
export const EPOCH_ISO = '1970-01-01T00:00:00.000Z';

export const ADDU_GRADE_POINTS: Record<AdduGrade, number | null> = {
  A: 4.0,
  'B+': 3.5,
  B: 3.0,
  'C+': 2.5,
  C: 2.0,
  D: 1.0,
  F: 0.0,
  FD: 0.0,
  WP: null,
};

export interface GradeOptionMeta {
  value: AdduGrade;
  label: string;
  pointsLabel: string;
  description: string;
}

export const ADDU_GRADE_OPTIONS: GradeOptionMeta[] = [
  { value: 'A', label: 'A', pointsLabel: '4.0', description: 'Excellent' },
  { value: 'B+', label: 'B+', pointsLabel: '3.5', description: 'Very Good' },
  { value: 'B', label: 'B', pointsLabel: '3.0', description: 'Good' },
  { value: 'C+', label: 'C+', pointsLabel: '2.5', description: 'Satisfactory' },
  { value: 'C', label: 'C', pointsLabel: '2.0', description: 'Acceptable' },
  { value: 'D', label: 'D', pointsLabel: '1.0', description: 'Minimal Pass' },
  { value: 'F', label: 'F', pointsLabel: '0.0', description: 'Failure' },
  { value: 'FD', label: 'FD', pointsLabel: '0.0', description: 'Failure Debarred' },
  { value: 'WP', label: 'WP', pointsLabel: '—', description: 'Withdrawn with Permission' },
];

export function createClientId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

function isDefaultExcludedCourse(code: string): boolean {
  return /^(NSTP|ASF)\b/i.test(code.trim());
}

function normalizeTermCode(raw: string): TermCode {
  const clean = raw.trim();
  if (clean === '2') return '2';
  if (clean === '3') return '3';
  return '1';
}

export function getTermLabel(termCode: TermCode): string {
  if (termCode === '1') return '1st Semester';
  if (termCode === '2') return '2nd Semester';
  return 'Intersession';
}

export function getYearLabel(yearLevel: number): string {
  const ordinals: Record<number, string> = {
    1: '1st Year',
    2: '2nd Year',
    3: '3rd Year',
    4: '4th Year',
    5: '5th Year',
  };
  return ordinals[yearLevel] ?? `Year ${yearLevel}`;
}

export function formatSemesterTitle(yearLevel: number, termCode: TermCode): string {
  return `${getYearLabel(yearLevel)} · ${getTermLabel(termCode)}`;
}

export function sortSemestersChronologically(semesters: SemesterBlock[]): SemesterBlock[] {
  return [...semesters].sort((a, b) => {
    if (a.yearLevel !== b.yearLevel) return a.yearLevel - b.yearLevel;
    return Number(a.termCode) - Number(b.termCode);
  });
}

export function collectGradesByCourseCode(roadmap: RoadmapState): Record<string, AdduGrade | null> {
  const map: Record<string, AdduGrade | null> = {};
  for (const sem of roadmap.semesters) {
    for (const course of sem.courses) {
      const normalized = course.code.trim().toUpperCase();
      if (normalized && course.grade) {
        map[normalized] = course.grade;
      }
    }
  }
  return map;
}

export function hasAnyEnteredGrades(roadmap: RoadmapState): boolean {
  return roadmap.semesters.some((sem) => sem.courses.some((course) => course.grade !== null));
}

export function findActiveSemester(roadmap: RoadmapState): SemesterBlock | undefined {
  return (
    roadmap.semesters.find((sem) => sem.courses.some((course) => !course.grade)) ??
    roadmap.semesters[0]
  );
}

export function buildRoadmapFromProgram(
  program: ProgramTemplate,
  preservedGrades?: Record<string, AdduGrade | null>,
  updatedAt = new Date().toISOString(),
): RoadmapState {
  const grouped = new Map<string, SemesterBlock>();

  for (const subj of program.subjects) {
    const yearLevel = Math.max(1, Math.min(6, Number.parseInt(subj.yearLevel, 10) || 1));
    const termCode = normalizeTermCode(subj.semester);
    const key = `y${yearLevel}-t${termCode}`;

    if (!grouped.has(key)) {
      grouped.set(key, {
        id: key,
        yearLevel,
        termCode,
        label: formatSemesterTitle(yearLevel, termCode),
        collapsed: false,
        courses: [],
      });
    }

    const normalizedCode = subj.subjNo.trim().toUpperCase();
    const preserved = preservedGrades ? (preservedGrades[normalizedCode] ?? null) : null;

    const entry: CourseEntry = {
      id: createClientId('crs'),
      code: subj.subjNo.trim(),
      title: subj.description.trim(),
      units: Number.isFinite(subj.units) ? subj.units : 0,
      grade: preserved,
      includeInQpi: !isDefaultExcludedCourse(subj.subjNo),
    };

    grouped.get(key)!.courses.push(entry);
  }

  let semesters = sortSemestersChronologically(Array.from(grouped.values()));
  if (semesters.length === 0) {
    semesters = [
      {
        id: 'y1-t1',
        yearLevel: 1,
        termCode: '1',
        label: formatSemesterTitle(1, '1'),
        collapsed: false,
        courses: [],
      },
    ];
  }

  return {
    programCode: program.code,
    programName: program.description,
    divisionCode: program.divisionCode,
    updatedAt,
    semesters,
  };
}

export function isRoadmapMissingProgramCourses(
  roadmap: RoadmapState,
  program: ProgramTemplate,
): boolean {
  const existingCodes = new Set<string>();
  for (const sem of roadmap.semesters) {
    for (const course of sem.courses) {
      const norm = course.code.trim().toUpperCase().replace(/\s+/g, ' ');
      if (norm) existingCodes.add(norm);
    }
  }
  return program.subjects.some((subj) => {
    const norm = subj.subjNo.trim().toUpperCase().replace(/\s+/g, ' ');
    return norm.length > 0 && !existingCodes.has(norm);
  });
}

export function reconcileRoadmapWithProgram(
  roadmap: RoadmapState,
  program: ProgramTemplate | undefined,
): RoadmapState {
  if (!program) return roadmap;
  // Auto-upgrade legacy BS-ASE-IT roadmaps that were saved before Year 3 and Year 4 were added,
  // preserving all existing Year 1-2 semesters, courses, and grades intact.
  if (
    roadmap.programCode.trim().toUpperCase() === 'BS-ASE-IT' &&
    !roadmap.semesters.some((sem) => sem.yearLevel >= 3)
  ) {
    const full = buildRoadmapFromProgram(program);
    const missingUpperTerms = full.semesters.filter((sem) => sem.yearLevel >= 3);
    if (missingUpperTerms.length > 0) {
      return {
        ...roadmap,
        programName: program.description,
        divisionCode: program.divisionCode,
        semesters: sortSemestersChronologically([
          ...roadmap.semesters,
          ...missingUpperTerms,
        ]),
      };
    }
  }
  return roadmap;
}

export function serializeRoadmapContent(roadmap: RoadmapState): string {
  return JSON.stringify({
    programCode: roadmap.programCode,
    programName: roadmap.programName,
    divisionCode: roadmap.divisionCode,
    semesters: roadmap.semesters,
  });
}

export function createBlankRoadmap(updatedAt = new Date().toISOString()): RoadmapState {
  return {
    programCode: 'CUSTOM',
    programName: 'Custom Academic Plan',
    divisionCode: 'CUSTOM',
    updatedAt,
    semesters: [
      {
        id: 'y1-t1',
        yearLevel: 1,
        termCode: '1',
        label: formatSemesterTitle(1, '1'),
        collapsed: false,
        courses: [
          {
            id: createClientId('crs'),
            code: 'GE 1100',
            title: 'Essentials in Catholic Theology',
            units: 3,
            grade: null,
            includeInQpi: true,
          },
          {
            id: createClientId('crs'),
            code: 'GE 1101',
            title: 'Introduction to Philosophical Methods',
            units: 3,
            grade: null,
            includeInQpi: true,
          },
        ],
      },
    ],
  };
}

export function formatQpi(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return value.toFixed(digits);
}

export function formatUnits(units: number): string {
  if (!Number.isFinite(units)) return '0.0';
  return Number.isInteger(units) ? `${units}.0` : units.toFixed(1);
}

export function calculateRoadmapSummary(roadmap: RoadmapState): RoadmapSummary {
  let totalQualityPoints = 0;
  let totalGradedUnits = 0;
  let totalCurriculumUnits = 0;
  let remainingQpiUnits = 0;
  let hasFailureHistory = false;
  let presidentsListCount = 0;
  let deansListCount = 0;

  const semesterSummaries: Record<string, SemesterSummary> = {};
  const orderedSemesterSummaries: SemesterSummary[] = [];

  for (const semester of roadmap.semesters) {
    let semTotalUnits = 0;
    let semGradedUnits = 0;
    let semUngradedQpiUnits = 0;
    let semQualityPoints = 0;
    let semHasFailure = false;
    let gradedCourseCount = 0;

    for (const course of semester.courses) {
      const units = Math.max(0, Number(course.units) || 0);
      semTotalUnits += units;
      totalCurriculumUnits += units;

      if (course.grade === 'F' || course.grade === 'FD') {
        semHasFailure = true;
        hasFailureHistory = true;
      }

      if (!course.includeInQpi) {
        continue;
      }

      const point = course.grade ? ADDU_GRADE_POINTS[course.grade] : null;
      if (point === null) {
        if (course.grade !== 'WP') {
          semUngradedQpiUnits += units;
          remainingQpiUnits += units;
        }
        continue;
      }

      gradedCourseCount += 1;
      semGradedUnits += units;
      semQualityPoints += point * units;
    }

    const semQpi = semGradedUnits > 0 ? semQualityPoints / semGradedUnits : null;

    let honorStanding: SemesterHonorStanding = 'Pending';
    if (semQpi !== null && semGradedUnits > 0) {
      if (semHasFailure) {
        honorStanding = 'Ineligible (F/FD)';
      } else if (semQpi >= PRESIDENTS_LIST_MIN_QPI && semGradedUnits >= MIN_HONOR_GRADED_UNITS) {
        honorStanding = "President's List";
        presidentsListCount += 1;
      } else if (
        semQpi >= DEANS_LIST_MIN_QPI &&
        semQpi < PRESIDENTS_LIST_MIN_QPI &&
        semGradedUnits >= MIN_HONOR_GRADED_UNITS
      ) {
        honorStanding = "Dean's List";
        deansListCount += 1;
      } else if (semQpi >= DEANS_LIST_MIN_QPI && semGradedUnits < MIN_HONOR_GRADED_UNITS) {
        honorStanding = 'Below 15 Units';
      } else {
        honorStanding = 'Regular Standing';
      }
    }

    totalQualityPoints += semQualityPoints;
    totalGradedUnits += semGradedUnits;

    const summary: SemesterSummary = {
      semesterId: semester.id,
      label: semester.label,
      yearLevel: semester.yearLevel,
      termCode: semester.termCode,
      totalUnits: semTotalUnits,
      gradedUnits: semGradedUnits,
      ungradedQpiUnits: semUngradedQpiUnits,
      qualityPoints: semQualityPoints,
      qpi: semQpi,
      hasFailure: semHasFailure,
      honorStanding,
      courseCount: semester.courses.length,
      gradedCourseCount,
    };

    semesterSummaries[semester.id] = summary;
    orderedSemesterSummaries.push(summary);
  }

  const cumulativeQpi = totalGradedUnits > 0 ? totalQualityPoints / totalGradedUnits : null;

  let latinHonorStanding: LatinHonorStanding = 'No Grades Yet';
  if (cumulativeQpi !== null && totalGradedUnits > 0) {
    if (hasFailureHistory) {
      latinHonorStanding = 'Ineligible (F/FD History)';
    } else if (cumulativeQpi >= SUMMA_MIN_QPI) {
      latinHonorStanding = 'Summa Cum Laude';
    } else if (cumulativeQpi >= MAGNA_MIN_QPI) {
      latinHonorStanding = 'Magna Cum Laude';
    } else if (cumulativeQpi >= CUM_LAUDE_MIN_QPI) {
      latinHonorStanding = 'Cum Laude';
    } else {
      latinHonorStanding = 'Below Honors Threshold';
    }
  }

  return {
    cumulativeQpi,
    totalQualityPoints,
    totalGradedUnits,
    totalCurriculumUnits,
    remainingQpiUnits,
    hasFailureHistory,
    latinHonorStanding,
    presidentsListCount,
    deansListCount,
    semesterSummaries,
    orderedSemesterSummaries,
  };
}

export interface TargetQpiProjection {
  requiredQpi: number | null;
  status: 'already-met' | 'achievable' | 'impossible' | 'no-remaining-units';
  projectedMaxQpi: number | null;
}

export function calculateTargetQpiProjection(
  currentQualityPoints: number,
  currentGradedUnits: number,
  remainingUnits: number,
  targetQpi: number,
): TargetQpiProjection {
  if (remainingUnits <= 0) {
    const current = currentGradedUnits > 0 ? currentQualityPoints / currentGradedUnits : 0;
    return {
      requiredQpi: null,
      status: current >= targetQpi && currentGradedUnits > 0 ? 'already-met' : 'no-remaining-units',
      projectedMaxQpi: currentGradedUnits > 0 ? current : null,
    };
  }

  const totalUnits = currentGradedUnits + remainingUnits;
  const neededPoints = targetQpi * totalUnits - currentQualityPoints;
  const requiredQpi = neededPoints / remainingUnits;
  const projectedMaxQpi = (currentQualityPoints + MAX_QPI_SCALE * remainingUnits) / totalUnits;

  if (requiredQpi <= 0) {
    return {
      requiredQpi: 0,
      status: 'already-met',
      projectedMaxQpi,
    };
  }

  if (requiredQpi > MAX_QPI_SCALE) {
    return {
      requiredQpi,
      status: 'impossible',
      projectedMaxQpi,
    };
  }

  return {
    requiredQpi,
    status: 'achievable',
    projectedMaxQpi,
  };
}
